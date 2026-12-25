/**
 * What every machine in the Authority has in common: signs on the floor that always get cleared away, walking in a
 * crowd without standing on each other, a body that flinches, wobbles and startles, and a death that comes apart.
 *
 * One file per machine has its model, its view (extends Machine) and its FoeDef (made with `staff()`).
 */
import * as THREE from 'three';
import { clamp, ease, easeAngle, easeOutBack, Spring, TAU, wrapAngle, yawOf } from '../core/math';
import type { Foe, FoeDef, FoeView, Game, Telegraph } from '../core/types';
import { Rig, rigModel, type PartDef, type RigModel } from '../look/rig';
import type { Stage } from '../look/stage';

export function go(f: Foe, state: string): void {
  f.state = state;
  f.st = 0;
}

// ───────────────────────────── signs on the floor ─────────────────────────────

/** Telegraphs by foe and name. Names starting with `~` outlive a daze (puddles); the rest belong to an attack. */
const SIGNS = new WeakMap<Foe, Map<string, Telegraph>>();

export function sign(f: Foe, key: string, t: Telegraph): Telegraph {
  let m = SIGNS.get(f);
  if (!m) SIGNS.set(f, (m = new Map()));
  m.get(key)?.end();
  m.set(key, t);
  t.set(0);
  return t;
}
export const signOf = (f: Foe, key: string): Telegraph | undefined => SIGNS.get(f)?.get(key);
export function unsign(f: Foe, key: string): void {
  const m = SIGNS.get(f);
  m?.get(key)?.end();
  m?.delete(key);
}
export function unsignAll(f: Foe, puddlesToo: boolean): void {
  const m = SIGNS.get(f);
  if (!m?.size) return;
  for (const [k, t] of m)
    if (puddlesToo || k[0] !== '~') {
      t.end();
      m.delete(k);
    }
}
/** How many are lying about, for tests. */
export const signCount = (f: Foe): number => SIGNS.get(f)?.size ?? 0;
/** think() ran on this step: not dazed, not dead, and there's somebody to be cross with. */
export const busy = (f: Foe): boolean => !f.dead && f.age - (f.mem.thought ?? -9) < 0.02;

// ───────────────────────────── getting about ─────────────────────────────

/** Metres of air between a foe and the hero. */
export function gapTo(f: Foe, g: Game): number {
  return Math.hypot(g.hero.x - f.x, g.hero.z - f.z) - f.r - g.hero.r;
}

/** Turn to the hero (or along the way there, when there's a wall between). `rate` caps rad/s, so slow things can be flanked. */
export function face(f: Foe, g: Game, dt: number, tc = 0.12, rate = 20): void {
  const h = g.hero;
  let to = yawOf(h.x - f.x, h.z - f.z);
  if (Math.hypot(f.vx, f.vz) > 0.6 && !g.land.sight(f.x, f.z, h.x, h.z)) to = yawOf(f.vx, f.vz);
  const n = easeAngle(f.yaw, to, tc, dt);
  f.yaw = wrapAngle(f.yaw + clamp(wrapAngle(n - f.yaw), -rate * dt, rate * dt));
}

/** Want to go (x, z), length 0–1, at `speed`, giving colleagues `room` metres. */
export function walk(f: Foe, g: Game, x: number, z: number, speed: number, room = 0.7): void {
  const m = f.mem;
  if ((m.crowdT ?? 0) <= g.time) {
    m.crowdT = g.time + 0.09 + (f.id % 4) * 0.013;
    let cx = 0;
    let cz = 0;
    for (const q of g.foes) {
      if (q === f || q.dead || q.away) continue;
      const dx = f.x - q.x;
      const dz = f.z - q.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const gap = d - f.r - q.r;
      if (gap > room) continue;
      const k = (1 - Math.max(0, gap) / room) / d;
      cx += dx * k;
      cz += dz * k;
    }
    m.crowdX = cx;
    m.crowdZ = cz;
  }
  // slide round the person in front; don't let them push you out of the queue
  const back = Math.min(0, m.crowdX * x + m.crowdZ * z) * 0.75;
  let vx = x + m.crowdX - x * back;
  let vz = z + m.crowdZ - z * back;
  const l = Math.hypot(vx, vz);
  if (l > 1) {
    vx /= l;
    vz /= l;
  }
  f.wx = vx * speed;
  f.wz = vz * speed;
}

/** Come within `stand` metres and circle there, waiting for a turn. Returns the gap. */
export function stalk(f: Foe, g: Game, speed: number, stand: number, room = 0.7): number {
  const h = g.hero;
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const d = Math.hypot(dx, dz) || 1;
  const gap = d - f.r - h.r;
  if (gap > stand + 0.3) {
    const r = g.route(f.x, f.z);
    walk(f, g, r.x, r.z, speed * (gap > stand + 1.2 ? 1 : 0.75), room);
    return gap;
  }
  const m = f.mem;
  if (g.time > (m.turnAt ?? 0)) {
    m.turnAt = g.time + g.rng.range(0.6, 1.9);
    m.side = g.rng.pick([-1, -0.6, 0, 0.6, 1]);
  }
  const back = gap < stand - 0.35 ? -1 : 0;
  walk(f, g, (dx / d) * back + (dz / d) * m.side * 0.7, (dz / d) * back - (dx / d) * m.side * 0.7, speed * 0.6, room * 1.6);
  return gap;
}
export function stand(f: Foe): void {
  f.wx = f.wz = 0;
}
/** Ready to attack again? Set with `tired`. */
export const ready = (f: Foe, g: Game): boolean => g.time >= (f.mem.readyAt ?? 0);
export function tired(f: Foe, g: Game, lo: number, hi: number): void {
  f.mem.readyAt = g.time + g.rng.range(lo, hi);
}

const LAST = new WeakMap<Game, number>();
/** Two of them never start on the same beat: call as a wind-up begins, and wait if it says no. */
export function turn(g: Game, apart = 0.24): boolean {
  if (g.time - (LAST.get(g) ?? -9) < apart) return false;
  LAST.set(g, g.time);
  return true;
}

/** Adds what everybody does: a startle when they notice you, and a moment to unfold when they arrive mid-fight. */
export function staff(d: FoeDef & { startle?: number }): FoeDef {
  const { think, startle = 0.42 } = d;
  return {
    ...d,
    think(f, g, dt) {
      const m = f.mem;
      m.thought = f.age;
      m.look = wrapAngle(yawOf(g.hero.x - f.x, g.hero.z - f.z) - f.yaw);
      if (!m.met) {
        m.met = 1;
        tired(f, g, 0.1, 0.9);
        if (startle) go(f, f.age < 0.3 ? 'arrive' : 'startle');
      }
      if (f.state === 'startle' || f.state === 'arrive') {
        f.wx = f.wz = 0;
        // the jump first, then the turn
        if (f.st > 0.12) face(f, g, dt, 0.08);
        if (f.st > startle + (f.id % 5) * 0.05) go(f, 'idle');
        return;
      }
      // a quirk is driving
      if (f.state === 'leap') return;
      think(f, g, dt);
    },
  };
}

// ───────────────────────────── bodies ─────────────────────────────

export interface StaffModel<K extends string> extends RigModel<K> {
  /** Middle and rough half-thickness of each part, to tumble round. */
  mid: Record<K, { c: THREE.Vector3; r: number }>;
}
/** A rig whose first part is `root`, standing on the floor: everything else hangs from it. */
export function staffModel<K extends string>(parts: Record<K | 'root', PartDef>): StaffModel<K | 'root'> {
  const model = rigModel(parts);
  const mid = {} as StaffModel<K | 'root'>['mid'];
  for (const n of model.names) {
    const p = parts[n].shape?.pos ?? [0, 0, 0];
    const box = new THREE.Box3().setFromArray(p);
    const size = box.getSize(new THREE.Vector3());
    mid[n] = { c: box.getCenter(new THREE.Vector3()), r: Math.max(0.03, Math.min(size.x, size.y, size.z) * 0.5) };
  }
  return { ...model, mid };
}

interface Bit {
  o: THREE.Object3D;
  mid: THREE.Vector3;
  r: number;
  c: THREE.Vector3;
  v: THREE.Vector3;
  axis: THREE.Vector3;
  w: number;
  t: number;
}
const dq = new THREE.Quaternion();
const tv = new THREE.Vector3();
const HEAT = new THREE.Color();

export abstract class Machine<K extends string> implements FoeView {
  readonly rig: Rig<K | 'root'>;
  readonly object: THREE.Group;
  readonly n: Record<K | 'root', THREE.Object3D>;
  /** Stride, in radians. */
  protected phase = 0;
  /** Smoothed metres per second, and turn in rad/s. */
  protected speed = 0;
  protected turn = 0;
  /** Follows f.tell up, and falls off quickly after. */
  protected tell = 0;
  /** Head turn toward the hero, radians. */
  protected look = 0;
  /** 0 busy with its own work, 1 has noticed you. */
  protected alert = 0;
  /** 0–1 emissive wash over the whole body, and its colour. */
  protected heat = 0;
  protected heatColor = 0xff6a2a;
  /** Radians per metre walked; how much a blow rocks it. */
  protected stride = 5;
  protected give = 1;
  private leanX = new Spring(0, 170, 10);
  private leanZ = new Spring(0, 170, 10);
  private squash = new Spring(0, 320, 15);
  private lastOuch = 0;
  private lastYaw: number;
  private lastState = '';
  private bits: Bit[] = [];
  private fallen = false;
  private seedN: number;

  constructor(
    readonly model: StaffModel<K | 'root'>,
    stage: Stage,
    readonly foe: Foe,
  ) {
    this.rig = new Rig(model, stage);
    this.object = this.rig.object;
    this.n = this.rig.node;
    this.lastYaw = foe.yaw;
    this.seedN = foe.id * 7.31;
    this.phase = foe.id * 1.7;
  }

  /** Pose the nodes, which are at rest. The shared flinch, hop and wobble are added after. */
  protected abstract move(f: Foe, dt: number, t: number): void;
  /** The state changed since the last frame. */
  protected entered(_state: string, _f: Foe): void {}

  /** Kick the body: + squashes, - stretches. */
  protected kick(v: number): void {
    this.squash.kick(v);
  }
  /** A steady random number for this one, 0–1. */
  protected rnd(i: number): number {
    const v = Math.sin(this.seedN + i * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  }

  pose(f: Foe, dt: number, t: number): void {
    if (f.dead) return this.fall(f, dt);
    if (!busy(f)) unsignAll(f, false);
    // in the gallery nobody thinks
    const on = busy(f) || (f.awake && f.mem.thought === undefined);
    const { rig, n } = this;
    if (f.state !== this.lastState) {
      this.entered((this.lastState = f.state), f);
      if (f.state === 'startle') this.kick(-5);
    }
    this.speed = ease(this.speed, Math.hypot(f.vx, f.vz), 0.06, dt);
    if (dt > 0) this.turn = ease(this.turn, wrapAngle(f.yaw - this.lastYaw) / dt, 0.08, dt);
    this.lastYaw = f.yaw;
    this.phase += this.speed * dt * this.stride;
    this.tell = on || f.tell > this.tell ? Math.max(f.tell, ease(this.tell, f.tell, 0.03, dt)) : ease(this.tell, 0, 0.08, dt);
    this.alert = ease(this.alert, f.awake && (on || f.status.dizzy > 0) ? 1 : 0, 0.1, dt);
    this.look = easeAngle(this.look, f.awake ? clamp(f.mem.look ?? 0, -1.1, 1.1) : 0, 0.1, dt);
    // which way the blow pushed, in our own directions
    if (f.ouch > this.lastOuch + 0.2) {
      const s = Math.sin(f.yaw);
      const c = Math.cos(f.yaw);
      const l = Math.hypot(f.kx, f.kz);
      const k = (this.give * 5.5) / (l || 1);
      this.leanX.kick((f.kx * s + f.kz * c) * k);
      this.leanZ.kick(-(f.kx * c - f.kz * s) * k);
      this.kick(4 * this.give);
    }
    this.lastOuch = f.ouch;

    rig.reset();
    this.heat = 0;
    this.move(f, dt, t);

    const r = n.root;
    r.rotation.x += this.leanX.step(0, dt);
    r.rotation.z += this.leanZ.step(0, dt);
    if (f.state === 'startle') {
      const k = clamp(f.st / 0.3, 0, 1);
      r.position.y += Math.sin(k * Math.PI) * 0.24 * this.give;
      r.rotation.x -= Math.sin(k * Math.PI) * 0.16;
    }
    if (f.status.dizzy > 0 && !f.away && f.mem.hop > 0) f.mem.hop = Math.max(0, f.mem.hop - dt * 9);
    if (f.mem.hop > 0) r.position.y += f.mem.hop / this.object.scale.y;
    if (f.status.dizzy > 0) {
      const k = Math.min(1, f.status.dizzy * 2);
      r.rotation.x += Math.sin(t * 5.2 + this.seedN) * 0.17 * k;
      r.rotation.z += Math.cos(t * 5.2 + this.seedN) * 0.17 * k;
      r.rotation.y += Math.sin(t * 2.6) * 0.3 * k;
    }
    if (f.hyped > 0) {
      r.rotation.z += Math.sin(t * 37 + this.seedN) * 0.035;
      r.position.y += Math.abs(Math.sin(t * 11 + this.seedN)) * 0.05;
    }
    const q = clamp(this.squash.step(0, dt), -0.35, 0.35);
    r.scale.x *= 1 + q * 0.6;
    r.scale.z *= 1 + q * 0.6;
    r.scale.y *= 1 - q;
    if (f.age < 0.34 && f.mem.met) {
      const k = Math.max(0.05, easeOutBack(clamp(f.age / 0.34, 0, 1), 2));
      r.scale.multiplyScalar(k);
      r.scale.y *= 0.6 + 0.4 * k;
    }
    rig.update(dt);
    this.warm();
  }

  /** Rig.update sets the hit flash; heat only shows when there isn't one. */
  private warm(): void {
    if (this.heat <= 0) return;
    const u = this.rig.mesh.material.uniforms.uFlash.value as THREE.Vector4;
    if (u.w > this.heat) return;
    HEAT.set(this.heatColor);
    u.set(HEAT.r, HEAT.g, HEAT.b, Math.min(0.85, this.heat));
  }

  /** Throw some parts off; they tumble, bounce and lie there. Direction and speed are in our own frame. */
  protected shed(names: readonly (K | 'root')[], dx: number, dz: number, power: number): void {
    this.object.updateWorldMatrix(true, true);
    names.forEach((name, i) => {
      const o = this.n[name];
      if (o.scale.x < 0.02 || !this.model.parts[name].shape || this.bits.some((b) => b.o === o)) return;
      const { c, r } = this.model.mid[name];
      this.object.attach(o);
      const at = tv.copy(c).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position).clone();
      const rr = (j: number) => this.rnd(i * 5 + j) - 0.5;
      const v = new THREE.Vector3(dx * power * (0.75 + rr(1) * 0.9) + rr(2) * 2.6 + at.x * 1.6, 1.4 + (rr(3) + 0.5) * 2.2 + power * 0.22 + at.y * 0.5, dz * power * (0.75 + rr(4) * 0.9) + rr(5) * 2.6 + at.z * 1.6);
      // roll the way it's going
      const axis = new THREE.Vector3(v.z + rr(6), rr(7) * 2, -v.x + rr(8)).normalize();
      this.bits.push({ o, mid: c, r: r * Math.min(o.scale.x, o.scale.y, o.scale.z), c: at, v, axis, w: 4 + power * 1.1 + rr(9) * 6, t: 0 });
    });
  }
  protected tumble(dt: number): void {
    for (const b of this.bits) {
      b.t += dt;
      b.v.y -= 17 * dt;
      b.c.addScaledVector(b.v, dt);
      if (b.c.y < b.r) {
        b.c.y = b.r;
        b.v.y = b.v.y < -1.2 ? -b.v.y * 0.36 : 0;
        b.v.x *= 0.62;
        b.v.z *= 0.62;
        b.w *= 0.55;
      }
      b.o.quaternion.premultiply(dq.setFromAxisAngle(b.axis, b.w * dt));
      b.o.position.copy(b.c).sub(tv.copy(b.mid).multiply(b.o.scale).applyQuaternion(b.o.quaternion));
    }
  }
  private fall(f: Foe, dt: number): void {
    if (!this.fallen) {
      this.fallen = true;
      unsignAll(f, true);
      const s = Math.sin(f.yaw);
      const c = Math.cos(f.yaw);
      const l = Math.hypot(f.kx, f.kz);
      const x = l ? f.kx / l : 0;
      const z = l ? f.kz / l : 0;
      this.collapse(f);
      this.shed(this.model.names, x * c - z * s, x * s + z * c, clamp(l * 0.55, 1.6, 5.5) / Math.sqrt(this.object.scale.y));
    }
    this.tumble(dt);
    // spent: nobody should mistake the pieces for something still at work
    this.rig.tint(0.34, 0.3, 0.32, Math.min(0.7, f.st * 5));
    this.rig.update(dt);
  }
  /** Just before it falls apart: put away what shouldn't fly. */
  protected collapse(_f: Foe): void {}

  flash(v: number): void {
    this.rig.flash(v);
  }
  tint(r: number, g: number, b: number, k: number): void {
    this.rig.tint(r, g, b, k);
  }
  gone(v: number): void {
    this.rig.gone(v);
  }
  dispose(): void {
    unsignAll(this.foe, true);
    this.rig.dispose();
  }
}

/** 0→1→0 over `len` seconds, for one-off gestures. */
export const beat = (st: number, len: number): number => (st < 0 || st > len ? 0 : Math.sin((st / len) * Math.PI));
/** A slow wander that never quite repeats, -1 to 1. */
export const drift = (t: number, k: number): number => Math.sin(t * 0.7 + k) * 0.6 + Math.sin(t * 1.63 + k * 2.1) * 0.4;
/** Something that happens for `on` seconds out of every `every`: 0–1 through it, or 0. */
export function habit(t: number, every: number, on: number, offset = 0): number {
  const k = (((t + offset) % every) + every) % every;
  return k < on ? k / on : 0;
}
export { TAU };
