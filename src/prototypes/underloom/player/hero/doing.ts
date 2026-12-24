import * as T from 'three';
import type { AttackKind } from '../../game/types';
import { stand, type Scene } from './acting';
import { clamp, lerp, smooth, type Pose } from './pose';
import { blade, strokes, sweep, type Stroke } from './swings';

/** Things done with the hands, laid over whatever the rest of the body is up to. */

const { sin, abs, max, min } = Math;
const a = new T.Vector3();

export function over(s: Scene, o: Pose) {
  const { p } = s;
  if (p.move === 'dead' || p.move === 'plunge' || p.attack?.kind === 'plunge') return;
  if (p.attack) strike(s, o, p.attack.kind, p.attack.t, p.attack.hitAt);
  else if (p.lens) peer(s, o);
  else if (p.aiming) aim(s, o);
  else if (p.carrying) carry(s, o);
  else if (p.line && p.move !== 'swing') line(s, o);
}
function strike(s: Scene, o: Pose, kind: AttackKind, t: number, hitAt: number) {
  if (kind === 'throw') return hurl(s, o, t, hitAt);
  const k: Stroke = strokes[kind as keyof typeof strokes];
  const angle = sweep(k, t, hitAt),
    onFoot = s.p.grounded;
  blade(k, angle, o.aim, o.barb);
  // The fist rides a smaller circle inside the hook's.
  o.crook = 'hand';
  o.choke = k.choke;
  o.arms[1].to(-0.045 + o.aim.x * k.arm, 0.82 + o.aim.y * k.arm * 0.95, 0.05 + o.aim.z * k.arm, 1);
  o.arms[1].elbow.set(-0.8, -0.5, -0.5);
  const about = Math.atan2(o.aim.x, max(o.aim.z, -0.35)),
    level = 1 - abs(sin(k.roll)),
    drive = smooth(t, 0, hitAt + 0.02);
  o.hips.y += about * 0.2 * level;
  o.chest.y = about * 0.46 * level + (kind === 'slash3' ? -0.12 : 0);
  o.neck.y = -about * 0.27 * level;
  o.head.y = -about * 0.33 * level;
  if (onFoot) {
    // A long step into it, up off the back heel.
    const front = k.lead ? -1 : 1;
    stand(s, o, k.lead, front * 0.08, lerp(0.08, 0.27, drive), 0, front * 0.1);
    stand(s, o, 1 - k.lead, front * -0.1, lerp(-0.1, -0.21, drive), 0.7 * drive, front * -0.5);
    o.hipsAt.set(0, -0.06 - 0.07 * drive, lerp(-0.07, 0.07, drive));
    o.pitch = lerp(-0.06, 0.13, drive);
  }
  if (kind === 'slash3' || kind === 'rise') {
    const lift = o.aim.y;
    o.chest.x = 0.24 - 0.42 * lift;
    o.hips.x = 0.12 - 0.14 * lift;
    o.head.x = -0.1 + 0.1 * lift;
    // Down with the blow, or up through the toes with the uppercut.
    if (onFoot) o.hipsAt.y += kind === 'rise' ? 0.07 * lift - 0.02 : 0.06 * lift - 0.02;
  } else {
    o.chest.x += 0.16;
    o.chest.z = -o.aim.x * 0.2;
    o.roll += o.aim.x * 0.08;
  }
  if (k.both) o.both = -0.2;
  // The free arm flies out opposite the hook.
  else o.arms[0].set(0.35 - 0.5 * o.aim.z * level - (kind === 'rise' ? 0.6 : 0), 0.85 + 0.3 * o.aim.x, 0.5, 0.15);
  o.look *= 0.35;
}
/** How far up or down the aim is, -1..1. */
function height(s: Scene) {
  s.near(s.p.aim, a).y -= 0.95;
  return clamp(a.normalize().y, -0.7, 0.8);
}
/** Side on, left arm cocked back by the ear, the right pointing the Crook out of the way. */
function aim(s: Scene, o: Pose) {
  const high = height(s);
  o.hips.y += 0.3;
  o.chest.y = 0.62;
  o.chest.x += -0.1 - high * 0.35;
  o.neck.y = -0.42;
  o.head.y = -0.42;
  const L = o.arms[0].to(0.27, 1.06 + 0.004 * sin(s.time * 31) - high * 0.05, -0.17, 1);
  L.grip.set(0, high, 1);
  L.elbow.set(0.6, 0.25, -1);
  o.staff(-0.2, 0.86, 0.26, -0.5, 0.75, 0.3, 0.02);
  o.look = 0.4;
}
function hurl(s: Scene, o: Pose, t: number, hitAt: number) {
  const k = smooth(t, 0, hitAt + 0.05),
    rest = smooth(t, 0.14, 0.28),
    high = height(s);
  if (s.p.grounded) {
    stand(s, o, 1, -0.09, lerp(0.02, 0.2, k), 0, -0.15);
    stand(s, o, 0, 0.1, -0.16, 0.6 * k, 0.5);
    o.hipsAt.set(0, -0.05 - 0.03 * k, lerp(-0.06, 0.06, k));
  }
  o.hips.y += lerp(0.3, -0.2, k);
  o.chest.y = lerp(0.62, -0.6, k) * (1 - 0.5 * rest);
  o.chest.x += lerp(-0.1, 0.35, k) - high * 0.3;
  o.neck.y = o.head.y = lerp(-0.42, 0.32, k) * (1 - 0.5 * rest);
  const L = o.arms[0].to(
    lerp(0.27, 0.0, k),
    lerp(1.06, 0.84 + high * 0.28, k) - 0.2 * rest,
    lerp(-0.17, 0.37, k) - 0.08 * rest,
    1 - 0.85 * k,
  );
  L.elbow.set(0.8, 0.1, -0.7);
  L.fingers.set(-0.1, high * 0.7 - 0.2, 1);
  L.palm.set(-0.4, -1, 0);
  o.staff(lerp(-0.2, -0.3, k), 0.8, lerp(0.26, -0.12, k), -0.6, 0.6, lerp(0.3, -0.6, k), 0.02);
  o.look = 0.4;
}
/** The lens up to the left eye, the other one shut. */
function peer(s: Scene, o: Pose) {
  o.lens = true;
  o.squint = 1;
  const L = o.arms[0].to(0.06, 1.08 + 0.004 * sin(s.time * 1.7) + o.hipsAt.y, 0.215, 0.75, true);
  // It rides with the head's lean, near enough.
  L.at.z += clamp(o.chest.x + o.hips.x) * 0.24;
  L.hold.set(-0.024, -0.086, 0.02);
  L.palm.set(0, 0, -1);
  L.fingers.set(-0.45, 0.9, 0.05);
  L.elbow.set(0.8, -0.8, 0.1);
  o.head.x += 0.05;
  o.head.z = 0.07;
}
function carry(s: Scene, o: Pose) {
  const e = s.p.carrying!;
  s.near(e.pos, a);
  const wide = clamp(e.radius, 0.06, 0.24),
    y = clamp(a.y + e.height * 0.42, 0.5, 1.15);
  o.sling();
  for (const h of o.arms) {
    h.to(a.x * 0.5 + h.side * (wide + 0.015), y, min(a.z, 0.34) - 0.02, 0.2);
    h.hold.set(-h.side * 0.016, -0.05, 0);
    h.palm.set(-h.side, 0.15, 0.1);
    h.fingers.set(-h.side * 0.35, 0.05, 1);
    h.elbow.set(h.side, -0.8, -0.4);
  }
  o.chest.x -= 0.1;
  o.chest.y *= 0.4;
  o.hips.x += 0.03;
}
/** The line leaves the left hand: thrown out straight, hauled in towards the hip. */
function line(s: Scene, o: Pose) {
  const { mode, to } = s.p.line!;
  s.near(to, a).y -= 0.9;
  a.normalize();
  const haul = mode === 'yank' ? 0.5 + 0.5 * sin(s.time * 9) : mode === 'back' ? 0.55 : 0,
    far = 0.37 - 0.2 * haul,
    about = clamp(Math.atan2(a.x, max(a.z, 0.1)), -1, 1);
  const L = o.arms[0].to(0.1 + a.x * far, 0.89 + a.y * far - 0.12 * haul, a.z * far + 0.03, 1);
  L.grip.copy(a);
  L.elbow.set(1, -0.4, -0.5);
  o.chest.y = -0.35 + about * 0.4 + haul * 0.5;
  o.neck.y = o.head.y = 0.15 + about * 0.2 - haul * 0.2;
  o.chest.x -= a.y * 0.15 + haul * 0.15;
}
