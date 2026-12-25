/**
 * The Fitter, alive. `moves.ts` decides the pose, this puts it on the rig: legs reach for real footprints, arms point where
 * they're told, the lamp stays level on a neck that's always a moment behind, and cloth, tag and hook trail after.
 */
import * as THREE from 'three';
import { clamp, ease, lerp, smooth, Spring, wrapAngle } from '../core/math';
import type { Hero, KitModel, KitMotion, Slot } from '../core/types';
import { makeGhost, makeLofi } from '../look/material';
import { Rig } from '../look/rig';
import type { Stage } from '../look/stage';
import type { Wear } from '../sim/wear';
import { fitter, LAMP, type FitterNode } from './fitter';
import { FRAME as F } from './frame';
import { blank, frameOf, KEYS, mix, type Pose } from './pose';
import * as go from './moves';

type Q4 = THREE.Quaternion;
const v3 = () => new THREE.Vector3();
const q4 = () => new THREE.Quaternion();
const eu = new THREE.Euler();
const euler = (q: Q4, x: number, y: number, z: number) => q.setFromEuler(eu.set(x, y, z, 'YXZ'));
const FWD = new THREE.Vector3(0, 0, 1);
const tmpA = v3();
const tmpB = v3();
const tmpC = v3();
const qa = q4();
const qb = q4();

/** Ankle above the floor in his own boots; kit feet hang from the same place. */
const ANKLE = 0.12;
const SHIN = F.shin - 0.06;
/** Metres per step, share of the stride on the ground, how high the boot swings. Steps match the sim's footfalls. */
const GAITS: Record<string, { step: number; stance: number; lift: number }> = {
  walk: { step: 1.05, stance: 0.4, lift: 0.15 },
  bounce: { step: 1.05, stance: 0.32, lift: 0.2 },
  roll: { step: 1.05, stance: 0.5, lift: 0 },
  stilt: { step: 1.5, stance: 0.42, lift: 0.17 },
  stomp: { step: 1.35, stance: 0.46, lift: 0.27 },
};

/** A boot: where it is in his own space, and when it's standing, where it's nailed to the floor. */
class Boot {
  x: number;
  y = 0;
  z = 0;
  pitch = 0;
  yaw: number;
  /** World spot it stands on, the step it's taking (0–1, 1 = down), and where from. */
  wx = 0;
  wz = 0;
  wyaw = 0;
  k = 1;
  dur = 0.2;
  fx = 0;
  fz = 0;
  fy = 0;
  fyaw = 0;
  /** What's left of the last jump between ways of moving. */
  ox = 0;
  oy = 0;
  oz = 0;
  op = 0;
  constructor(readonly side: -1 | 1) {
    this.x = side * F.hipX;
    this.yaw = side * 0.2;
  }
}

export class HeroView {
  readonly rig: Rig<FitterNode>;
  readonly object: THREE.Group;
  /** World position of the lamp, for the lighting. */
  readonly lampAt = new THREE.Vector3(0, 1.6, 0);
  private kit = new Map<string, KitModel>();
  private socket: Record<string, THREE.Object3D>;
  private w: Wear | null = null;
  /** Everything worn flashes and tints along with him, so it gets its own copy of the loose material. */
  private kitMat: THREE.ShaderMaterial;

  private want = blank();
  private act = blank();
  private shown = blank();
  /** Difference at the last cut between two acts, fading. */
  private left = blank();
  private leftTc = 0.06;
  private key = 'free';
  private lastSt = 0;
  private fresh = true;

  private boots = { r: new Boot(-1), l: new Boot(1) };
  private feet: 'gait' | 'plant' | 'air' = 'plant';
  private air: go.Air = [0, 0, 0, 0, 0, 0, 0, 0];
  private stride = 0;
  private hatOn = false;

  private yaw = 0;
  private turn = 0;
  private vx = 0;
  private vz = 0;
  private ax = 0;
  private az = 0;
  private hitWas = 0;
  private shootWas = 0;
  private blowX = 0;
  private blowZ = 0;
  private down = 0;

  private neckP = new Spring(0, 105, 7.5);
  private neckR = new Spring(0, 95, 7);
  private neckY = new Spring(0, 130, 11);
  private bob = new Spring(0, 260, 15);
  private skirtP = new Spring(0, 130, 11);
  private skirtR = new Spring(0, 130, 11);
  private tagP = new Spring(0, 90, 5);
  private tagR = new Spring(0, 90, 5);
  private hookP = new Spring(0, 240, 6);
  private hookR = new Spring(0, 240, 6);
  private land = new Spring(0, 320, 17);
  private lidL = new Spring(1.1, 900, 48);
  private lidR = new Spring(1.1, 900, 48);
  private lidT = new Spring(0.2, 500, 34);
  private kick = new Spring(0, 420, 24);
  private ghost: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  private bored = 0;
  private look = { yaw: 0, pitch: 0, roll: 0, lid: 0, odd: 0 };
  private lookNow = { yaw: 0, pitch: 0, roll: 0, lid: 0, odd: 0 };
  private lookT = 1.4;
  private lookN = 3;
  private tapT = 7;
  private blinkT = 2;
  private eyeX = 0;
  private eyeY = 0;

  private qHips = q4();
  private qBody = q4();
  private qNeck = q4();

  constructor(private stage: Stage) {
    this.rig = new Rig(fitter, stage);
    this.object = this.rig.object;
    // staff first, then this where they hide him, then him
    this.ghost = new THREE.Mesh(fitter.geometry, makeGhost(stage.world, this.rig.mesh.material.uniforms.uParts));
    this.ghost.frustumCulled = false;
    this.ghost.renderOrder = 1;
    this.rig.mesh.renderOrder = 2;
    this.object.add(this.ghost);
    this.kitMat = makeLofi(stage.world, { snap: true });
    this.kitMat.uniforms.uFlash = this.rig.mesh.material.uniforms.uFlash;
    this.kitMat.uniforms.uTint = this.rig.mesh.material.uniforms.uTint;
    const at = (p: THREE.Object3D, x: number, y: number, z: number) => {
      const o = new THREE.Object3D();
      o.position.set(x, y, z);
      p.add(o);
      return o;
    };
    const n = this.rig.node;
    this.socket = {
      tool: at(n.handR, 0, -0.3, 0.012),
      arm: at(n.armL, 0, -F.upperArm, 0),
      gun: at(n.body, 0.3, 0.68, -0.02),
      head: at(n.head, 0, LAMP.y + 0.36, LAMP.z),
      back: at(n.body, 0, 0.38, -0.21),
      legs: at(n.root, 0, 0, 0),
      footL: at(n.shinL, 0, -SHIN, 0),
      footR: at(n.shinR, 0, -SHIN, 0),
      device0: at(n.body, 0.3, 0.06, 0.1),
      device1: at(n.body, -0.3, 0.06, 0.1),
      device2: at(n.body, 0.12, 0.06, -0.22),
    };
  }

  /** Rebuild what's worn: everything, or one slot. */
  wear(w: Wear, only?: Slot): void {
    this.w = w;
    const put = (key: string, m: KitModel | null) => {
      const old = this.kit.get(key);
      if (old) for (const o of [old.object, old.right]) {
        o?.removeFromParent();
        o?.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
      }
      this.kit.delete(key);
      if (!m) return;
      for (const o of [m.object, m.right]) o?.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (mesh.material === this.stage.matLoose) mesh.material = this.kitMat;
        mesh.renderOrder = 2;
      });
      this.kit.set(key, m);
      if (key === 'legs' && m.right) {
        this.socket.footL.add(m.object);
        this.socket.footR.add(m.right);
      } else this.socket[key].add(m.object);
    };
    for (const s of ['tool', 'arm', 'gun', 'head', 'back', 'legs'] as const) if (!only || only === s) {
      put(s, w.def(s)?.model(this.stage) ?? null);
    }
    if (!only || only === 'device') for (let i = 0; i < 3; i++) {
      const it = w.device(i);
      put(`device${i}`, it ? w.defOf(it).model(this.stage) : null);
    }
    this.hatOn = !!w.def('head');
  }

  pose(h: Hero, dt: number, t: number): void {
    const { rig, want } = this;
    const n = rig.node;
    const legs = this.w?.legs;
    const gait = legs?.gait ?? 'walk';
    const lift = legs?.lift ?? 0;
    const wheels = this.kit.has('legs') && !this.kit.get('legs')!.right;
    const speed = Math.hypot(h.vx, h.vz);
    const share = h.hp / h.hpMax;
    const low = h.act === 'down' ? 0 : smooth(0.42, 0.08, share);
    this.measure(h, dt);

    // ── what he's trying to do
    for (const k of KEYS) want[k] = 0;
    const g = GAITS[gait];
    const walking = h.act !== 'dodge' && h.act !== 'down' && speed > (this.feet === 'gait' ? 0.55 : 0.95) && !(h.act === 'swing' && speed < 3.2);
    const pace = clamp(speed / 5.4, 0, 1.25);
    go.stand(want, t, low);
    this.idle(h, dt, t, speed, low);
    if (walking) {
      if (this.feet !== 'gait') this.stride = this.boots.r.z < this.boots.l.z ? g.stance : (g.stance + 0.5) % 1;
      this.stride = (this.stride + (speed * dt) / (2 * this.stepLen(gait, speed))) % 1;
      go.stroll(want, this.stride, pace, gait, low, this.vz, this.vx);
    }
    // look where he'd shoot
    const aimRel = wrapAngle(h.aimYaw - h.yaw);
    want.lw += clamp(aimRel, -1.1, 1.1) * 0.6;
    want.wx += clamp(aimRel, -1, 1) * 0.7;

    // ── acts, laid over the top
    let mode: 'gait' | 'plant' | 'air' = walking ? 'gait' : 'plant';
    let floorW = 1;
    const key = h.act === 'swing' ? `swing${h.combo}` : h.act;
    const cut = key !== this.key || (h.act !== 'free' && h.st < this.lastSt - 1e-4);
    let tc = 0.09;
    let feet: go.Feet | null = null;
    let hitAt = 0.1;
    if (h.act === 'swing' && h.swing) {
      const sp = this.w?.stat('toolSpeed') ?? 1;
      hitAt = h.swing.hitAt / sp;
      const side = h.combo === -1 ? 1 : -1;
      Object.assign(this.act, want);
      const k = go.swing(this.act, h.swing, side, h.combo % 2 === 1, h.st, hitAt, h.swing.end / sp);
      mix(want, this.act, k);
      if (h.swing.shape === 'spin') want.ry = this.act.ry;
      feet = go.swingFeet(h.swing, side);
      if (h.swing.shape === 'spin') mode = 'air';
      if (h.swing.shape === 'spin') this.air.splice(0, 8, -0.24, 0, -0.05, 0, 0.24, 0, 0.05, 0);
      tc = clamp(hitAt * 0.2, 0.012, 0.03);
    } else if (h.act === 'dodge') {
      const k = clamp(h.st / (legs?.time ?? 0.34), 0, 1);
      go.dodge(want, this.air, legs?.dodge ?? 'roll', k);
      mode = 'air';
      tc = 0.022;
    } else if (h.act === 'soup') {
      go.soup(want, h.st);
      tc = 0.03;
    } else if (h.act === 'wave') go.wave(want, h.st);
    else if (h.act === 'down') {
      const up = h.dead ? 0 : clamp((h.st - 1.04) / 0.46, 0, 1);
      floorW = go.down(want, this.air, h.st, up, t);
      this.down = h.st;
      mode = 'air';
      tc = 0.04;
    }
    if (h.act !== 'down') this.down = 0;
    if (wheels) {
      // bolted to his seat: whatever he does, he does it from the waist up
      want.hy = Math.max(want.hy, -0.03);
      want.hx = want.hz = 0;
      want.hp *= 0.35;
      want.hw *= 0.35;
    }

    // ── things that happen to him
    if (h.pulse.hit > this.hitWas + 0.3) {
      rig.flash(1);
      const kn = Math.hypot(h.kx, h.kz) || 1;
      const c = Math.cos(h.yaw);
      const s = Math.sin(h.yaw);
      this.blowX = (h.kx * c - h.kz * s) / kn;
      this.blowZ = (h.kx * s + h.kz * c) / kn;
      this.neckP.kick(-this.blowZ * 7);
      this.neckR.kick(this.blowX * 7);
      this.hookP.kick(9);
      this.land.kick(-0.9);
    }
    this.hitWas = h.pulse.hit;
    if (h.pulse.hit > 0 && h.act !== 'down') {
      const f = h.pulse.hit * h.pulse.hit;
      want.bp += this.blowZ * 0.34 * f;
      want.br -= this.blowX * 0.34 * f;
      want.hx += this.blowX * 0.06 * f;
      want.hz += this.blowZ * 0.07 * f;
      want.li = lerp(want.li, 2.15, Math.min(1, f * 2));
      want.lt = lerp(want.lt, -0.25, f);
    }
    if (h.pulse.shoot > this.shootWas + 0.3) {
      this.kick.kick(5.5);
      this.neckR.kick(1.6);
    }
    this.shootWas = h.pulse.shoot;
    const recoil = this.kick.step(0, dt);
    want.bw += recoil * 0.55;
    want.br += recoil * 0.25;
    want.sl += recoil * 0.12;
    if (h.status.dizzy > 0 && h.act !== 'down') {
      const d = Math.min(1, h.status.dizzy * 3);
      want.lp += Math.sin(t * 5.2) * 0.26 * d;
      want.lr += Math.cos(t * 5.2) * 0.34 * d;
      want.hx += Math.sin(t * 3.3) * 0.05 * d;
      want.br += Math.sin(t * 3.3 + 0.7) * 0.16 * d;
      want.bp += Math.cos(t * 2.6) * 0.1 * d;
      want.ld += Math.sin(t * 4) * 0.8 * d;
      want.wx = Math.cos(t * 9) * d;
      want.wy = Math.sin(t * 9) * d;
    }
    if (h.status.damp > 0) want.br += Math.sin(t * 41) * 0.012 * Math.min(1, h.status.damp);
    if (h.status.live > 0) want.lr += Math.sin(t * 57) * 0.05 * Math.min(1, h.status.live);
    if (wheels) {
      want.bp += clamp(-this.az * 0.011, -0.35, 0.35);
      want.br += clamp(this.ax * 0.011, -0.3, 0.3);
      want.hx = 0;
      want.hz *= 0.3;
    }

    // ── cuts between acts: carry the difference over and let it fade
    if (this.fresh) Object.assign(this.shown, want);
    if (cut) {
      for (const k of KEYS) this.left[k] = this.shown[k] - want[k];
      // turning right round is the same as not turning
      this.left.rp = wrapAngle(this.left.rp);
      this.left.ry = wrapAngle(this.left.ry);
      this.leftTc = h.act === 'free' ? (this.key === 'dodge' ? 0.05 : 0.11) : tc;
      if (this.key === 'dodge' && h.act !== 'dodge') this.land.kick(legs?.dodge === 'hop' ? -2.6 : -1.3);
      this.key = key;
    }
    this.lastSt = h.st;
    const keep = Math.exp(-dt / this.leftTc);
    for (const k of KEYS) this.shown[k] = want[k] + (this.left[k] *= keep);
    const q = this.shown;

    // ── body
    rig.reset();
    const squash = this.land.step(0, dt);
    const sq = clamp(q.sq + squash * 0.5, -0.3, 0.3);
    const drop = squash * 0.35;
    n.root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    n.root.rotation.set(q.rp, q.ry, 0, 'YXZ');
    n.root.position.set(0, q.ru + q.rh - q.rh * Math.cos(q.rp), -q.rh * Math.sin(q.rp));
    euler(this.qHips, q.hp, q.hw, q.hr);
    n.hips.position.set(q.hx, F.hipY + lift + q.hy + Math.min(0, drop), q.hz);
    n.hips.quaternion.copy(this.qHips);
    euler(this.qBody, q.bp, q.bw, q.br);
    n.body.quaternion.copy(qa.copy(this.qHips).invert().multiply(this.qBody));

    // ── legs
    n.legL.scale.setScalar(wheels ? 0 : 1);
    n.legR.scale.setScalar(wheels ? 0 : 1);
    if (!wheels) {
      this.stepBoots(h, dt, mode, feet, hitAt, gait, speed, floorW);
      this.leg(this.boots.r, n.legR, n.shinR, this.socket.footR, lift);
      this.leg(this.boots.l, n.legL, n.shinL, this.socket.footL, lift);
    }
    this.feet = mode;

    // ── arms
    n.armR.position.y += q.sr;
    n.armR.position.z += q.qr;
    n.armL.position.y += q.sl;
    n.armL.position.z += q.ql;
    const up = tmpA;
    const fore = tmpB;
    const qBi = qb.copy(this.qBody).invert();
    const arm = (node: THREE.Object3D, ux: number, uy: number, uz: number, fx: number, fy: number, fz: number, out: Q4) => {
      up.set(ux, uy, uz);
      fore.set(fx, fy, fz);
      frameOf(out, up, tmpC.copy(fore).addScaledVector(FWD, 0.15), true);
      node.quaternion.copy(qBi).multiply(out);
    };
    const qR = q4();
    arm(n.armR, q.ux, q.uy, q.uz, q.fx, q.fy, q.fz, qR);
    const qF = frameOf(q4(), fore, tmpC.set(q.tx, q.ty, q.tz), true);
    n.handR.quaternion.copy(qR.invert()).multiply(qF);
    const qT = frameOf(q4(), up.set(q.tx, q.ty, q.tz), fore.set(q.ex, q.ey, q.ez));
    const tool = this.socket.tool;
    tool.quaternion.copy(qF.clone().invert()).multiply(qT);
    tool.position.set(0, -0.3, 0.012);
    const qL = q4();
    arm(n.armL, q.vx, q.vy, q.vz, q.gx, q.gy, q.gz, qL);
    const qG = frameOf(q4(), fore, tmpC.set(q.px, q.py, q.pz), true);
    this.socket.arm.quaternion.copy(qL.invert()).multiply(qG);

    // ── neck and lamp: the lamp keeps level, the neck is always late
    const hipAll = n.hips.position.y + q.ru;
    const late = clamp((this.fresh ? (this.bob.x = hipAll) : this.bob.step(hipAll, dt)) - hipAll, -0.12, 0.12);
    const np = clamp(this.neckP.step(clamp(-this.az * 0.013, -0.45, 0.45), dt), -0.9, 0.9);
    const nr = clamp(this.neckR.step(clamp(this.ax * 0.013, -0.45, 0.45), dt), -0.9, 0.9);
    const ny = clamp(this.neckY.step(clamp(-this.turn * 0.055, -0.8, 0.8), dt), -1, 1);
    const stoop = q.bp - 0.12;
    n.neck1.rotation.x += -stoop * 0.42 + np * 0.4 + q.nk * 0.45;
    n.neck2.rotation.x += np * 0.3 - late * 2.4 + q.nk * 0.35;
    n.neck3.rotation.x += np * 0.2 - late * 1.8 + q.nk * 0.2;
    n.neck1.rotation.z += nr * 0.5 - q.br * 0.5;
    n.neck2.rotation.z += nr * 0.45;
    n.neck1.rotation.y += ny * 0.5;
    this.qNeck.copy(this.qBody);
    for (const k of ['neck1', 'neck2', 'neck3', 'neck4'] as const) this.qNeck.multiply(n[k].quaternion);
    euler(qa, q.lp + np * 0.55 + late * 0.8, q.lw + ny * 0.7, q.lr + nr * 0.6);
    n.head.quaternion.copy(this.qNeck.invert()).multiply(qa);

    // ── face
    this.face(h, dt, q);

    // ── loose things
    const lean = qa.copy(this.qHips).invert().multiply(this.qBody);
    n.skirt.quaternion.slerp(lean, 0.14);
    const legF = Math.max(0, this.boots.r.z, this.boots.l.z) * 0.18;
    n.skirt.rotateX(clamp(this.skirtP.step(clamp(this.vz * 0.045 - this.az * 0.006 - legF, -0.35, 0.5), dt), -0.4, 0.6));
    n.skirt.rotateZ(clamp(this.skirtR.step(clamp(-this.vx * 0.04 + this.ax * 0.006, -0.4, 0.4), dt), -0.45, 0.45));
    n.tag.rotation.x = clamp(-q.bp * 0.9 + this.tagP.step(clamp(this.vz * 0.05 - this.az * 0.015, -1, 1), dt), -1.5, 0.12);
    n.tag.rotation.z += this.tagR.step(clamp(-this.vx * 0.05 + this.ax * 0.012 - this.turn * 0.06, -1, 1), dt) - q.br;
    n.collar.rotation.x = -np * 0.12;
    n.collar.rotation.z = -nr * 0.12;
    n.hook.rotation.x = clamp(this.hookP.step(clamp(-this.az * 0.02 - np * 0.8, -0.8, 0.8), dt), -1.1, 1.1) - 0.1 - q.lp * 0.6;
    n.hook.rotation.z = clamp(this.hookR.step(clamp(this.ax * 0.02 + nr * 0.8, -0.8, 0.8), dt), -1.1, 1.1) - q.lr * 0.6;
    n.hook.rotation.y = 0.5;
    if (this.hatOn) {
      n.hook.scale.setScalar(0);
      n.hood.scale.set(0.98, 1, 0.98);
    }
    // worn kit comes loose as he does
    this.socket.head.rotation.set(low * 0.12 + np * 0.12, 0, low * 0.2 + nr * 0.18);
    this.socket.back.rotation.set(low * 0.1, 0, -low * 0.09);

    // ── gun: level, and pointing where it will shoot
    const pitch = low * 0.32 + (h.act === 'down' ? 0.7 : 0) - recoil * 1.1;
    euler(qa, pitch, h.act === 'dodge' ? 0 : aimRel, 0);
    this.socket.gun.quaternion.copy(qBi).multiply(qa);
    this.socket.gun.position.set(0.3, 0.68, -0.02).addScaledVector(tmpA.set(0, 0, 1).applyQuaternion(this.socket.gun.quaternion), -Math.max(0, recoil) * 0.5);

    // ── flask out, tool on the belt
    n.flask.scale.setScalar(q.fk > 0.03 ? q.fk : 0);
    n.flask.quaternion.copy(qF.clone().invert()).multiply(euler(qa, lerp(0.2, -0.4, q.fk), 0.3, lerp(0.4, 2.55, smooth(0.08, 0.2, h.act === 'soup' ? h.st : 0))));

    const st = h.status;
    if (st.live > 0) rig.tint(1.1, 1.05, 0.5, 0.35 * Math.min(1, st.live * 3));
    else if (st.damp > 0) rig.tint(0.55, 0.75, 1.1, 0.4 * Math.min(1, st.damp * 3));
    else if (st.rusty > 0) rig.tint(1.1, 0.6, 0.35, 0.4 * Math.min(1, st.rusty * 3));
    else rig.tint(1, 1, 1, 0);

    this.object.position.set(h.x, h.y, h.z);
    this.object.rotation.y = h.yaw;
    if (q.hb > 0.01) {
      // the tool hangs from the belt while that hand is busy
      this.object.updateWorldMatrix(true, true);
      const p = n.handR.worldToLocal(n.body.localToWorld(tmpA.set(-0.33, 0.08, 0.02)));
      tool.position.lerp(p, q.hb);
      tool.quaternion.slerp(qa.copy(qF).invert().multiply(frameOf(q4(), tmpA.set(-0.25, -0.62, -0.5), tmpB.set(1, 0, 0))), q.hb);
    }
    rig.update(dt);
    n.head.localToWorld(this.lampAt.set(0, LAMP.y + 0.17, LAMP.z));

    // ── everything he's wearing
    const m: KitMotion = { t, speed, vx: this.vx, vz: this.vz, turn: this.turn, swing: h.pulse.swing, hit: h.pulse.hit, shoot: h.pulse.shoot, soup: h.pulse.soup, dodge: h.pulse.dodge, hp: share };
    for (const k of this.kit.values()) k.update?.(dt, m);
    this.fresh = false;
  }

  /** Speed, acceleration and turning in his own frame. */
  private measure(h: Hero, dt: number): void {
    if (this.fresh) this.yaw = h.yaw;
    const c = Math.cos(h.yaw);
    const s = Math.sin(h.yaw);
    const vx = h.vx * c - h.vz * s;
    const vz = h.vx * s + h.vz * c;
    if (dt > 0) {
      this.ax = ease(this.ax, clamp((vx - this.vx) / dt, -70, 70), 0.035, dt);
      this.az = ease(this.az, clamp((vz - this.vz) / dt, -70, 70), 0.035, dt);
      this.turn = ease(this.turn, clamp(wrapAngle(h.yaw - this.yaw) / dt, -14, 14), 0.045, dt);
    }
    this.vx = vx;
    this.vz = vz;
    this.yaw = h.yaw;
  }

  /** Glances, taps and blinks when there's nothing better to do. */
  private idle(h: Hero, dt: number, t: number, speed: number, low: number): void {
    const { want, look, lookNow } = this;
    const calm = h.act === 'free' && speed < 0.4 && h.pulse.hit <= 0 && h.pulse.shoot <= 0;
    this.bored = calm ? this.bored + dt : 0;
    if (this.bored > 0.7) {
      this.lookT -= dt;
      if (this.lookT <= 0) {
        go.glance(++this.lookN, look);
        this.lookT = 1.1 + (((Math.sin(this.lookN * 91.7) * 1000) % 1) + 1) * 1.3;
      }
    } else {
      look.yaw = look.pitch = look.roll = look.lid = look.odd = 0;
      this.lookT = 0.5;
      this.tapT = 6;
    }
    // the filament looks first, the head follows
    this.eyeX = ease(this.eyeX, clamp((look.yaw - lookNow.yaw) * 1.6, -1, 1) + look.yaw * 0.3, 0.04, dt);
    this.eyeY = ease(this.eyeY, clamp(-(look.pitch - lookNow.pitch) * 2, -1, 1), 0.04, dt);
    const tc = this.bored > 0.7 ? 0.16 : 0.08;
    for (const k of ['yaw', 'pitch', 'roll', 'lid', 'odd'] as const) lookNow[k] = ease(lookNow[k], look[k], tc, dt);
    want.lw += lookNow.yaw * 0.85;
    want.bw += lookNow.yaw * 0.2;
    want.lp += lookNow.pitch;
    // seen from behind he tips the lamp to show the most light: the dome when his head is bare, the back of the jar under a hat
    const cam = this.stage.camera.position;
    const from = Math.atan2(cam.x - this.object.position.x, cam.z - this.object.position.z) - h.yaw;
    if (h.act === 'free') want.lp += smooth(-0.1, -0.9, Math.cos(from)) * (this.hatOn ? 0.26 : -0.24);
    want.lr += lookNow.roll * 0.7;
    want.li += lookNow.lid;
    want.ld += lookNow.odd;
    want.wx += this.eyeX;
    want.wy += this.eyeY;
    if (this.bored > 1) {
      this.tapT -= dt;
      if (this.tapT < 0) {
        const k = go.tap(want, clamp(-this.tapT / 1.5, 0, 1));
        if (k > 0.8) this.neckR.kick(dt * 26);
        if (this.tapT < -1.5) this.tapT = 11 + 5 * Math.sin(t);
      }
    }
    // the tired blink: longer when he's worse
    this.blinkT -= dt;
    const shut = 0.11 + low * 0.14;
    if (this.blinkT < -shut) this.blinkT = 1.8 + (((Math.sin(t * 77) * 1000) % 1) + 1) * 1.9;
    if (this.blinkT < 0) want.li = 2.35;
  }

  private face(h: Hero, dt: number, q: Pose): void {
    const n = this.rig.node;
    const l = clamp(this.lidL.step(clamp(q.li + q.ld * 0.5, 0.5, 2.4), dt), 0.4, 2.45);
    const r = clamp(this.lidR.step(clamp(q.li - q.ld * 0.5, 0.5, 2.4), dt), 0.4, 2.45);
    const tilt = this.lidT.step(q.lt, dt);
    n.lidL.scale.y = l;
    n.lidR.scale.y = r;
    n.lidL.rotation.z = -tilt;
    n.lidR.rotation.z = tilt;
    // he goes out when he goes down: one stutter, then dark, and back on with a cough
    const d = this.down;
    const up = d - 1.04;
    const off = h.act === 'down' && ((d > 0.1 && d < 0.17) || (d > 0.36 && (h.dead || up < 0.2)));
    n.glass.scale.setScalar(off ? 0 : 1);
    n.dead.scale.setScalar(off ? 1 : 0);
    n.wick.scale.setScalar(off ? 0.0001 : q.wk);
    n.wick.position.x += clamp(q.wx, -1.2, 1.2) * 0.02;
    n.wick.position.y += clamp(q.wy, -1.2, 1.2) * 0.016 + (1 - q.wk) * 0.12;
  }

  private stepLen(gait: string, speed: number): number {
    return GAITS[gait].step * (gait === 'walk' ? lerp(0.6, 1, smooth(0.8, 3.6, speed)) : 1);
  }

  private stepBoots(h: Hero, dt: number, mode: 'gait' | 'plant' | 'air', feet: go.Feet | null, hitAt: number, gait: string, speed: number, floorW: number): void {
    const { r, l } = this.boots;
    const g = GAITS[gait];
    const c = Math.cos(h.yaw);
    const s = Math.sin(h.yaw);
    const toWorld = (x: number, z: number): [number, number] => [h.x + x * c + z * s, h.z - x * s + z * c];
    const changed = mode !== this.feet || this.fresh;
    const dirX = speed > 0.01 ? this.vx / speed : 0;
    const dirZ = speed > 0.01 ? this.vz / speed : 1;
    for (const b of [r, l]) {
      const px = b.x;
      const py = b.y;
      const pz = b.z;
      const pp = b.pitch;
      if (mode === 'gait') {
        const step = this.stepLen(gait, speed);
        const slow = smooth(3.6, 0.8, speed);
        const stance = lerp(g.stance, 0.6, gait === 'walk' ? slow : 0);
        const p = (this.stride + (b.side > 0 ? 0.5 : 0)) % 1;
        const half = step * stance;
        const back = 0.11 * (1 - slow);
        const front = half - back;
        const rear = -half - back;
        let along: number;
        if (p < stance) {
          const k = p / stance;
          along = lerp(front, rear, k);
          b.pitch = k < 0.16 ? lerp(-0.32, 0, k / 0.16) : smooth(0.55, 1, k) * 0.75;
          b.y = Math.sin(Math.max(0, b.pitch)) * 0.15;
        } else {
          const k = (p - stance) / (1 - stance);
          along = lerp(rear, front, smooth(0, 1, k) * 0.7 + k * 0.3);
          b.pitch = lerp(0.95, -0.32, smooth(0.1, 0.85, k));
          b.y = Math.sin(Math.PI * k ** 0.8) * g.lift * lerp(0.7, 1, clamp(speed / 5, 0, 1)) + (1 - k) * 0.1;
        }
        b.x = b.side * lerp(0.155, 0.115, clamp(speed / 5, 0, 1)) + dirX * along;
        b.z = dirZ * along + 0.02;
        b.yaw = b.side * 0.1 + Math.atan2(dirX, Math.abs(dirZ) + 0.001) * 0.5 * Math.sign(dirZ || 1);
        if (dirZ < -0.2) b.pitch *= -0.3;
      } else if (mode === 'air') {
        const i = b.side > 0 ? 4 : 0;
        const a = this.air;
        b.x = lerp(b.side * 0.17, a[i], floorW);
        b.y = a[i + 1];
        b.z = a[i + 2];
        b.pitch = a[i + 3];
        b.yaw = b.side * 0.15;
      } else {
        if (changed) {
          [b.wx, b.wz] = toWorld(b.x, b.z);
          b.wyaw = h.yaw + b.yaw;
          b.k = 1;
          b.fy = b.y;
        }
        const homeX = feet ? feet[b.side > 0 ? 2 : 0] : b.side > 0 ? 0.195 : -0.175;
        const homeZ = feet ? feet[b.side > 0 ? 3 : 1] : b.side > 0 ? 0.075 : -0.075;
        const homeY = b.side > 0 ? 0.32 : -0.2;
        const [gx, gz] = toWorld(homeX + this.vx * 0.06, homeZ + this.vz * 0.06);
        const other = b === r ? l : r;
        const off = Math.hypot(b.wx - gx, b.wz - gz);
        const twist = Math.abs(wrapAngle(h.yaw + homeY - b.wyaw));
        if (b.k >= 1 && (off > (feet ? 0.07 : 0.13) || twist > 0.75 || b.fy > 0.02) && (other.k >= 0.6 || off > 0.5 || !!feet)) {
          b.k = 0;
          b.dur = feet ? Math.max(0.07, hitAt * 0.95) : 0.17;
          b.fx = b.wx;
          b.fz = b.wz;
          b.fyaw = b.wyaw;
        }
        if (b.k < 1) {
          b.k = Math.min(1, b.k + dt / b.dur);
          const e = smooth(0, 1, b.k);
          b.wx = lerp(b.fx, gx, e);
          b.wz = lerp(b.fz, gz, e);
          b.wyaw = b.fyaw + wrapAngle(h.yaw + homeY - b.fyaw) * e;
          b.y = Math.sin(Math.PI * b.k) * Math.min(0.1, 0.03 + off * 0.16) + b.fy * (1 - b.k);
          b.pitch = Math.sin(Math.PI * b.k) * 0.35;
          if (b.k >= 1) b.fy = 0;
        } else {
          b.y = 0;
          b.pitch = 0;
        }
        const dx = b.wx - h.x;
        const dz = b.wz - h.z;
        b.x = dx * c - dz * s;
        b.z = dx * s + dz * c;
        b.yaw = wrapAngle(b.wyaw - h.yaw);
      }
      if (changed && mode !== 'plant' && !this.fresh) {
        b.ox = px + b.ox - b.x;
        b.oy = py + b.oy - b.y;
        b.oz = pz + b.oz - b.z;
        b.op = pp + b.op - b.pitch;
      } else if (changed) b.ox = b.oy = b.oz = b.op = 0;
      const keep = Math.exp(-dt / (mode === 'air' ? 0.03 : 0.06));
      b.ox *= keep;
      b.oy *= keep;
      b.oz *= keep;
      b.op *= keep;
    }
  }

  /** Two bones and a boot: hip to wherever the boot is, knee forwards. */
  private leg(b: Boot, thigh: THREE.Object3D, shin: THREE.Object3D, foot: THREE.Object3D, lift: number): void {
    const hip = tmpA.set(b.side * F.hipX, 0, 0).applyQuaternion(this.qHips).add(this.rig.node.hips.position);
    const pitch = b.pitch + b.op;
    const yaw = b.yaw;
    const to = tmpB.set(b.x + b.ox, ANKLE + lift + Math.max(0, b.y + b.oy), b.z + b.oz).sub(hip);
    const len = clamp(to.length(), 0.14, F.thigh + SHIN - 0.004);
    to.normalize();
    const pole = tmpC.set(Math.sin(yaw), 0.12, Math.cos(yaw));
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    const ca = clamp((F.thigh ** 2 + len ** 2 - SHIN ** 2) / (2 * F.thigh * len), -1, 1);
    const sa = Math.sqrt(1 - ca * ca);
    const along = v3().copy(to).multiplyScalar(ca).addScaledVector(pole, sa);
    const lower = v3().copy(to).multiplyScalar(len).addScaledVector(along, -F.thigh);
    const q1 = frameOf(q4(), along, pole, true);
    const q2 = frameOf(q4(), lower, pole, true);
    thigh.quaternion.copy(qa.copy(this.qHips).invert()).multiply(q1);
    shin.quaternion.copy(q1.invert()).multiply(q2);
    foot.quaternion.copy(q2.invert()).multiply(euler(qa, pitch, yaw, 0));
  }

  dispose(): void {
    for (const m of this.kit.values()) for (const o of [m.object, m.right]) o?.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
    this.kit.clear();
    this.kitMat.dispose();
    this.ghost.material.dispose();
    this.rig.dispose();
  }
}
