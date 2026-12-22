import * as THREE from 'three';
import { clamp, ground, lerp, smooth } from './mountain';
import type { ArmPose, RiderPose } from './rider';
import { createSim, newState, speedOf, type Input, type SimEvent, type State } from './sim';
import type { Stamp } from './snow';
import type { World } from './world';

/**
 * Turns the physics state into everything you see of the rider: how the board sits, how the body
 * stacks over it, the trench it leaves and the snow it throws.
 */
export interface Copy { arms: [ArmPose, ArmPose]; bend: number; tip: number; twist: number; weight: number }

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const H = 1 / 120;

export function createRide(world: World, regular: () => boolean) {
  const sim = createSim(world.mountain, regular);
  let a: State = newState();
  let owed = 0;
  let px = a.x;
  let ps = a.s;
  let was: { x: number; s: number } | null = null;
  let flop = 0;
  let puff = 0;
  let edgeV = 0;
  let edgeS = 0;
  let lean = 0;
  let pitch = -0.1;
  const pose: RiderPose = {
    position: v3(), quaternion: new THREE.Quaternion(), regular: true, crouch: 0, tip: 0, bend: 0, twist: 0, look: 0, velocity: v3(), limp: 0,
    arms: [{ upper: v3(0, -1, 0), fore: v3(0, -1, 0) }, { upper: v3(0, -1, 0), fore: v3(0, -1, 0) }],
  };
  const f = v3();
  const up = v3();
  const right = v3();
  const basis = new THREE.Matrix4();
  const flip = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI);
  const at = v3();
  const out = v3();
  let time = 0;

  const groundNormal = (x: number, s: number, o: THREE.Vector3) => {
    const e = 0.5;
    return o.set(-(ground(x + e, s) - ground(x - e, s)) / (2 * e), 1, (ground(x, s + e) - ground(x, s - e)) / (2 * e)).normalize();
  };

  const place = (dt: number, copy: Copy | null) => {
    time += dt;
    const reg = regular();
    pose.regular = reg;
    const m = reg ? 1 : -1;
    // Between fixed steps, slide along the last velocity so motion stays smooth at any frame rate.
    const x = a.x + a.vx * owed;
    const s = a.s + a.vs * owed;
    const y = a.air ? a.y + a.vy * owed : ground(x, s);
    edgeV += ((a.edge - edgeS) * 160 - edgeV * 22) * Math.min(dt, 0.03);
    edgeS += edgeV * Math.min(dt, 0.03);
    const e = edgeS;
    const ae = Math.abs(e);
    const yaw = a.heading + a.spin;
    groundNormal(x, s, up);
    up.lerp(v3(0, 1, 0), a.air ? clamp(0.35 + a.airTime * 1.5) : 0.35).normalize();
    // The board lies along the snow under its nose and tail. In the air it keeps that pitch and levels out.
    const hx = Math.sin(yaw);
    const hs = Math.cos(yaw);
    const slope = a.air ? -0.12 : (ground(x + hx * 0.6, s + hs * 0.6) - ground(x - hx * 0.6, s - hs * 0.6)) / 1.2;
    pitch += (slope - pitch) * (1 - Math.exp(-dt * (a.air ? 2.5 : 30)));
    f.set(hx, pitch, -hs).normalize();
    up.addScaledVector(f, -up.dot(f)).normalize();
    right.crossVectors(f, up).normalize();
    const airLean = a.air ? clamp(a.spinRate * 0.05, -0.35, 0.35) + 0.25 * (a.grab ? -m : 0) * smooth(0, 0.3, a.grabTime) : 0;
    lean += (e + airLean - lean) * Math.min(1, dt * 18);
    const u2 = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(right, Math.sin(lean));
    const r2 = v3().crossVectors(f, u2);
    basis.makeBasis(r2, u2, f.clone().negate());
    pose.quaternion.setFromRotationMatrix(basis);
    if (a.tumble > 0) {
      flop += dt * lerp(2, 11, clamp(a.tumble / 1.7));
      pose.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(flop, flop * 0.4, Math.sin(flop) * 0.5)));
    } else flop = 0;
    if (!reg) pose.quaternion.multiply(flip);
    const sink = a.air ? 0 : 0.012 + 0.045 * ae;
    pose.position.set(x, y - sink + 0.10 * Math.sin(ae) + (a.tumble > 0 ? 0.55 * Math.abs(Math.sin(flop * 0.5)) : 0), -s);
    pose.velocity.set(a.vx, a.air ? a.vy : (y - (was ? ground(was.x, was.s) : y)) / Math.max(dt, 1e-3), -a.vs);
    pose.velocity.y = clamp(pose.velocity.y, -14, 8);
    was = { x, s };

    // ---------- body ----------
    const v = speedOf(a);
    const toe = e * m; // positive when leaning towards the chest
    const settle = smooth(0, 6, v);
    const breathe = Math.sin(time * 1.7) * 0.012;
    const load = clamp(a.squash * 0.9 + 0.13 * ae + a.crouch * 0.8, 0, 1);
    const flight = a.air ? smooth(0, 0.25, a.airTime) : 0;
    let crouch = lerp(-0.03 + 0.04 * settle + load, 0.42 + 0.35 * (a.grab ? 1 : 0), flight) + breathe;
    if (a.done) crouch = lerp(crouch, 0.02, smooth(0.8, 2.2, a.doneTime));
    let tip = toe > 0 ? -0.30 * toe : -0.30 * toe;
    tip += 0.10 * settle + 0.35 * flight * (a.grab ? 1 : 0.2);
    let bend = 0.05 * settle + 0.10 * Math.sin(time * 0.9) * 0.3;
    let twist = 0.72 - 0.38 * toe - clamp(a.spinRate * 0.09 * m, -0.5, 0.5) * flight;
    if (a.done) twist = lerp(twist, 0.25, smooth(0.5, 2, a.doneTime));

    // Arms hang loose, spread for balance as the edge bites, and float up in the air.
    const wide = clamp(ae * 1.05 + a.squash * 0.8 + flight * 0.9);
    const wob = Math.sin(time * 2.3) * 0.05 + Math.sin(time * 5.1) * 0.03 * settle;
    const front = [v3(0.22, -0.92 + 0.62 * wide + wob, -0.40 - 0.62 * wide), v3(0.52, -0.78 + 0.66 * wide - wob, -0.34 - 0.55 * wide)];
    const rear = [v3(0.02, -0.95 + 0.52 * wide - wob, 0.42 + 0.60 * wide), v3(0.42, -0.86 + 0.50 * wide + wob, 0.24 + 0.52 * wide)];
    if (a.grab && a.air) {
      const g = smooth(0.0, 0.22, a.grabTime);
      const reach = a.grab === 1 ? front : rear;
      reach[0].lerp(v3(a.grab === 1 ? -0.1 : 0.30, -1.0, a.grab === 1 ? -0.10 : 0.10), g);
      reach[1].lerp(v3(a.grab === 1 ? -0.35 : 0.10, -1.0, a.grab === 1 ? 0.05 : -0.10), g);
    }
    if (a.done) {
      const k = smooth(1.4, 2.1, a.doneTime) * (0.75 + 0.25 * Math.sin(time * 7));
      for (const [i, arm] of [front, rear].entries()) {
        arm[0].lerp(v3(0.1, 0.75, i ? 0.7 : -0.7), k);
        arm[1].lerp(v3(0.05, 1.0, i ? 0.25 : -0.25), k);
      }
    }
    const mirror = (p: THREE.Vector3) => p.setX(p.x * m);
    const [L, R] = reg ? [front, rear] : [rear, front];
    const make = (p: THREE.Vector3[]): ArmPose => ({ upper: mirror(p[0]).normalize(), fore: mirror(p[1]).normalize() });
    const arms: [ArmPose, ArmPose] = [make(L), make(R)];
    if (copy && copy.weight > 0) {
      const w = copy.weight * (a.tumble > 0 ? 0 : 1);
      arms.forEach((arm, i) => {
        if (a.grab && a.air) return;
        arm.upper.lerp(copy.arms[i].upper, w).normalize();
        arm.fore.lerp(copy.arms[i].fore, w).normalize();
      });
      bend = lerp(bend, copy.bend, w * 0.8);
      tip = lerp(tip, tip * 0.6 + copy.tip * 0.7, w);
      twist = lerp(twist, copy.twist, w * 0.6);
    }
    if (a.tumble > 0) for (const arm of arms) arm.upper.add(v3(Math.sin(flop * 2.3), Math.cos(flop * 1.7), Math.sin(flop * 1.1))).normalize();
    // Arm directions are in the travel frame; carry them round with the spin.
    const ease = 1 - Math.exp(-dt * 13);
    arms.forEach((arm, i) => {
      pose.arms[i].upper.lerp(arm.upper, ease).normalize();
      pose.arms[i].fore.lerp(arm.fore, ease).normalize();
    });
    pose.crouch += (crouch - pose.crouch) * (1 - Math.exp(-dt * 16));
    pose.tip += (tip - pose.tip) * (1 - Math.exp(-dt * 10));
    pose.bend += (bend - pose.bend) * (1 - Math.exp(-dt * 10));
    pose.twist += (twist - pose.twist) * (1 - Math.exp(-dt * 8));
    pose.look += (clamp(a.turnRate * -0.22 + (a.air ? clamp(a.spinRate * -0.08, -0.5, 0.5) : 0), -0.6, 0.6) * (reg ? 1 : 1) - pose.look) * (1 - Math.exp(-dt * 6));
    return { x, s, y, yaw, e, v };
  };

  const trail = (p: ReturnType<typeof place>, dt: number) => {
    const { x, s, yaw, e, v } = p;
    const ae = Math.abs(e);
    const stamps: Stamp[] = [];
    const nose = 0.34;
    const cx = x + Math.sin(yaw) * nose;
    const cs = s + Math.cos(yaw) * nose;
    const down = !a.air || a.tumble > 0;
    const skid = Math.min(Math.abs(a.slip), 6);
    if (down && dt > 0) {
      const gap = Math.hypot(cx - px, cs - ps);
      if (gap < 4) {
        const n = Math.max(1, Math.ceil(gap / 0.6));
        for (let i = 0; i < n; i++)
          stamps.push({
            x0: lerp(px, cx, i / n), s0: lerp(ps, cs, i / n), x1: lerp(px, cx, (i + 1) / n), s1: lerp(ps, cs, (i + 1) / n),
            half: a.tumble > 0 ? 0.45 : 0.095 + 0.035 * ae + skid * 0.03 + a.squash * 0.08,
            depth: a.tumble > 0 ? 0.16 : 0.06 + 0.19 * ae + a.squash * 0.10,
            lip: a.tumble > 0 ? 0.10 : 0.022 + 0.085 * ae + skid * 0.014,
            side: ae < 0.05 ? 0 : Math.sign(e),
          });
      }
      // The board presses the snow flat along its whole length, so no lip can bury the tail.
      if (a.tumble <= 0)
        stamps.push({ x0: x - Math.sin(yaw) * 0.66, s0: s - Math.cos(yaw) * 0.66, x1: x + Math.sin(yaw) * 0.61, s1: s + Math.cos(yaw) * 0.61, half: 0.145, depth: 0.075 + 0.15 * ae, lip: 0, side: 0 });
      // Thrown snow peels off the working edge, outward and up.
      const work = clamp((ae * 0.85 + skid * 0.20) * smooth(3, 13, v));
      const side = -Math.sign(e || 1);
      out.set(Math.cos(yaw) * side, 0, Math.sin(yaw) * side);
      const fx = Math.sin(yaw);
      const fz = -Math.cos(yaw);
      if (work > 0.05) {
        puff += dt;
        const drift = v3(a.vx * 0.42, 0, -a.vs * 0.42);
        at.set(x - fx * 0.35 + out.x * 0.16, ground(x, s) + 0.07, -s - fz * 0.35 + out.z * 0.16);
        world.powder.emit({
          at, spread: 0.20, jitter: 0.95, size: 0.075 + 0.095 * work, life: 1.35, dense: 0.62 + 0.45 * work,
          velocity: drift.clone().addScaledVector(out, 1.1 + 2.5 * work).add(v3(0, 1.25 + 2.3 * work, 0)),
          puffs: dt * (420 + 560 * work) * work, crumbs: dt * 300 * work * work,
        });
      }
      if (v > 5) {
        at.set(x - fx * 0.65, ground(x, s) + 0.05, -s - fz * 0.65);
        world.powder.emit({ at, spread: 0.16, jitter: 0.5, size: 0.055, life: 0.9, dense: 0.30, velocity: v3(a.vx * 0.5, 0.7, -a.vs * 0.5), puffs: dt * 60, crumbs: dt * 26 });
      }
      if (a.tumble > 0.5) {
        at.set(x, ground(x, s) + 0.3, -s);
        world.powder.emit({ at, spread: 0.5, jitter: 2.2, size: 0.13, life: 1.1, dense: 0.7, velocity: v3(a.vx * 0.5, 1.6, -a.vs * 0.5), puffs: dt * 90, crumbs: dt * 240 });
      }
    }
    px = cx;
    ps = cs;
    world.carve(stamps, x, s);
  };

  const api = {
    get state() {
      return a;
    },
    pose,
    sim,
    reset(s = 6) {
      a = newState(s);
      sim.reset();
      owed = 0;
      was = null;
      px = a.x;
      ps = a.s;
      lean = edgeS = edgeV = 0;
      world.fresh();
      world.carve([], a.x, a.s);
    },
    /** Advance physics by dt seconds and pose the rider. */
    update(input: Input, dt: number, copy: Copy | null): SimEvent[] {
      const events: SimEvent[] = [];
      owed += dt;
      while (owed >= H) {
        sim.step(a, input, H, events);
        input.pop = 0;
        owed -= H;
      }
      for (const ev of events) {
        if (ev.type === 'land' && ev.impact > 2) {
          const k = clamp(ev.impact / 12);
          at.set(a.x, a.y + 0.05, -a.s);
          world.powder.emit({ at, spread: 0.45, jitter: 2.6 * k + 0.7, size: 0.085 + 0.075 * k, life: 0.95, dense: 0.62, velocity: v3(a.vx * 0.66, 0.5 + 1.1 * k, -a.vs * 0.66), puffs: 46 * k + 8, crumbs: 130 * k });
        }
      }
      trail(place(dt, copy), dt);
      return events;
    },
  };
  return api;
}
export type Ride = ReturnType<typeof createRide>;
