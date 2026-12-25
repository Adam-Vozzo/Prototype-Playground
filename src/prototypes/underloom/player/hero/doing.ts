import * as T from 'three';
import type { AttackKind } from '../../game/types';
import { stand, type Scene } from './acting';
import { clamp, lerp, smooth, type Pose } from './pose';
import { strokeOf } from '../heads';
import { blade, sweep } from './swings';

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
  else if (p.unpicking) unpick(s, o, p.unpicking.at, p.unpicking.beat);
  else {
    if (p.flame && (p.move === 'ground' || p.move === 'air') && !(p.mending ?? 0) && !p.learning) lantern(s, o);
    if (p.tolled && p.tolled.t < 0.42) toll(o, p.tolled.t);
    else if (p.fumble) fumble(s, o, p.fumble);
    else if (s.lit < 0.42 && p.move !== 'cling' && p.move !== 'ledge') light(s, o, s.lit);
  }
}
/** The Crook held up and out, to see by. */
function lantern(s: Scene, o: Pose) {
  if (o.crook !== 'hand') return;
  const bob = 0.012 * sin(s.gait.phase * 4 * Math.PI) * s.gait.moving,
    low = s.p.crouch ? 0.24 : 0;
  o.staff(-0.25, 0.8 + bob - low, 0.2, -0.06, 1, 0.3 + 0.12 * s.gait.moving, 0.04);
  o.arms[1].elbow.set(-0.7, -0.7, -0.3);
}
/** The hook comes round and knocks the hat. The hat minds. */
function toll(o: Pose, t: number) {
  const hit = smooth(t, -0.05, 0),
    back = smooth(t, 0.03, 0.34),
    k = hit * (1 - back),
    ring = Math.exp(-max(0, t) * 7) * sin(max(0, t) * 46);
  o.staff(lerp(-0.33, -0.3, k), lerp(0.7, 0.86, k), lerp(0.02, 0.09, k), lerp(-0.42, 0.33, k), 1, lerp(0.1, -0.06, k), 0.12);
  o.arms[1].elbow.set(-1, -0.3, -0.3);
  o.bellTilt.x += 0.05 * ring;
  o.bellTilt.z -= 0.3 * ring + 0.06 * k;
  o.head.z -= 0.09 * ring + 0.05 * k;
  o.head.x += 0.1 * k;
  o.chest.z += 0.08 * k;
  // Both eyes shut against it, and the other arm out as if the floor had gone soft.
  o.lids = max(o.lids, 1 - smooth(t, 0.2, 0.4));
  o.arms[0].set(0.1, 0.75 + 0.2 * ring, 0.45, 0.05);
  o.stretch *= 1 - 0.045 * k + 0.03 * ring;
  o.look *= 0.2;
}
/** Hook down in front of the face and a hand round it; then up. Or pinched out. */
function light(s: Scene, o: Pose, t: number) {
  const k = smooth(t, 0, 0.05) * (1 - smooth(t, 0.2, 0.42));
  if (o.crook !== 'hand') return;
  o.staff(lerp(-0.25, -0.2, k), lerp(0.8, 0.5, k), lerp(0.2, 0.2, k), lerp(-0.06, 0.12, k), 1, lerp(0.3, 0.16, k), lerp(0.04, 0.16, k));
  const L = o.arms[0].to(lerp(0.24, 0.04, k), lerp(0.6, 1.08, k), lerp(0.04, 0.32, k), s.p.flame ? 0.3 : 0.7);
  L.palm.set(-1, 0, -0.2);
  L.fingers.set(-0.2, 1, 0.1);
  L.elbow.set(0.8, -0.7, 0.1);
  o.head.x += 0.08 * k;
  o.neck.y -= 0.12 * k;
  o.look *= 1 - 0.8 * k;
}
/** One foot against it and a long pull from the hips, until it gives. */
function unpick(s: Scene, o: Pose, at: T.Vector3, beat: number) {
  const give = 0.68,
    pull = beat < give ? smooth(beat, 0.08, give) : 1,
    snap = beat < give ? 0 : smooth(beat, give, give + 0.08) * (1 - smooth(beat, give + 0.16, 1));
  s.near(at, a);
  const high = clamp(a.y, 0.35, 1.3),
    x = clamp(a.x, -0.2, 0.25),
    far = clamp(a.z - 0.25, 0.16, 0.42);
  o.sling();
  const L = o.arms[0].to(
    lerp(x, 0.16, pull * 0.5) + 0.2 * snap,
    lerp(high, 0.86, pull * 0.45 + 0.4 * snap),
    lerp(far, 0.16, pull) - 0.28 * snap,
    1,
  );
  L.elbow.set(1, -0.1, -0.9);
  L.grip.set(0, 0, 1);
  const R = o.arms[1].to(-0.07 + x * 0.5, lerp(high, 0.8, 0.35 + 0.2 * pull), lerp(far * 0.95, 0.24, pull * 0.8) + 0.1 * snap, 1);
  R.elbow.set(-1, -0.4, -0.7);
  R.grip.set(0, 0, 1);
  if (s.p.grounded) {
    stand(s, o, 1, -0.1, 0.24, -0.1, -0.1);
    stand(s, o, 0, 0.12, -0.2, 0.15 * pull, 0.35);
    o.hipsAt.set(0, -0.1 - 0.05 * pull + 0.05 * snap, lerp(0.05, -0.12, pull) - 0.05 * snap);
  }
  o.pitch = lerp(0.12, -0.16, pull) - 0.12 * snap;
  o.chest.x += lerp(0.18, 0.02, pull);
  o.chest.y = lerp(-0.25, 0.22, pull) + 0.45 * snap;
  o.neck.y = -o.chest.y * 0.45;
  o.head.y = -o.chest.y * 0.45;
  o.head.z += 0.05 * pull;
  if (beat < give) o.lids = max(o.lids, 0.45 * pull);
}
function strike(s: Scene, o: Pose, kind: AttackKind, t: number, hitAt: number) {
  if (kind === 'throw') return hurl(s, o, t, hitAt);
  const k = strokeOf(s.p.crook, kind);
  if (k.thrust) return poke(s, o, kind, t, hitAt, k.choke, k.lead);
  if (k.spin) return whirl(s, o, t, hitAt, k.choke, k.roll > 1 ? 1 : -1);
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
/** Straight out from the hip, both hands, all the weight behind the front foot. */
function poke(s: Scene, o: Pose, kind: AttackKind, t: number, hitAt: number, choke: number, lead: number) {
  const draw = smooth(t, 0, hitAt * 0.55),
    out = smooth(t, hitAt * 0.5, hitAt + 0.03),
    home = smooth(t, hitAt + 0.1, hitAt + 0.3),
    big = kind === 'slash3' ? 1 : 0.65,
    x = out * (1 - 0.8 * home),
    back = draw * (1 - out);
  o.crook = 'hand';
  o.choke = choke;
  o.aim.set(0.05, 0.04 + 0.05 * back, 1).normalize();
  o.barb.set(0, 1, 0);
  o.arms[1].to(-0.13 + 0.05 * x, 0.78 + 0.05 * x, -0.12 - 0.14 * back + 0.5 * x, 1);
  o.arms[1].elbow.set(-1, 0.1, -0.7);
  o.both = 0.26;
  o.hips.y += lerp(-0.35 * draw, 0.28, x);
  o.chest.y = lerp(-0.55 * draw, 0.55 * big + 0.1, x);
  o.neck.y = o.head.y = -o.chest.y * 0.45 - o.hips.y * 0.3;
  o.chest.x += 0.12 + 0.2 * x * big;
  if (s.p.grounded) {
    const front = lead ? -1 : 1;
    stand(s, o, lead, front * 0.09, lerp(0.06, 0.24 + 0.12 * big, x), 0, front * 0.1);
    stand(s, o, 1 - lead, front * -0.11, lerp(-0.12, -0.26 - 0.06 * big, x), 0.75 * x, front * -0.5);
    o.hipsAt.set(0, -0.06 - 0.1 * x * big, lerp(-0.07 * draw, 0.1 * big, x));
    o.pitch = lerp(-0.05, 0.2 * big, x);
  }
  o.look *= 0.3;
}
/** A long slow start, then the weight has the say and the feet do what they can. */
function whirl(s: Scene, o: Pose, t: number, hitAt: number, choke: number, way: number) {
  const wind = smooth(t, 0, hitAt * 0.7),
    // Once round, fastest as it goes by the front.
    go = clamp((t - hitAt * 0.55) / 0.42),
    turn = 1 - (1 - go) ** 1.7,
    slow = smooth(t, hitAt + 0.26, hitAt + 0.5),
    out = smooth(t, hitAt * 0.5, hitAt) * (1 - 0.75 * slow);
  o.crook = 'hand';
  o.choke = choke;
  o.both = -0.2;
  o.spin = way * (go > 0 ? -1.1 + turn * (2 * Math.PI + 1.1) : -1.1 * wind);
  o.aim.set(way * lerp(-0.85, -0.1, out), lerp(0.1, -0.02 + 0.16 * sin(turn * Math.PI * 2), out), lerp(-0.5, 1, out)).normalize();
  o.barb.set(way, 0, 0);
  o.arms[1].to(-0.05 - 0.03 * way, 0.8, 0.12 + 0.26 * out, 1);
  o.arms[1].elbow.set(-1, -0.1, -0.4);
  // Hanging back off it, or it would leave without you.
  o.pitch = -0.24 * out;
  o.hipsAt.set(0, -0.07 - 0.05 * out, 0);
  o.chest.x += 0.1 + 0.12 * wind * (1 - out);
  o.chest.y = way * lerp(-0.5 * wind, 0.15, out);
  o.head.x += 0.12 * out;
  if (s.p.grounded) {
    o.legs[0].set(0.42 - 0.25 * sin(turn * 12), 0.55, 0, 0.16);
    o.legs[1].set(0.1 + 0.3 * sin(turn * 12), 0.62, 0.1, 0.16);
  }
  o.look = 0;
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
/**
 * Something not learned yet, tried anyway. The hand goes to where it would be, finds nothing, and comes back. Small, and over in half a
 * second: it answers the button without pretending.
 */
function fumble(s: Scene, o: Pose, f: { id: string; t: number; to: T.Vector3 | null }) {
  const k = smooth(f.t, 0, 0.07) * (1 - smooth(f.t, 0.34, 0.6)),
    find = sin(clamp(f.t / 0.34) * Math.PI * 3) * k,
    L = o.arms[0];
  const reach = (x: number, y: number, z: number, curl: number) => {
    // From wherever the arm was, out and back.
    L.to(lerp(0.2, x, k), lerp(0.62, y, k), lerp(0.05, z, k), lerp(0.4, curl, k));
    return L;
  };
  if (f.id === 'catch' || f.id === 'unpick') {
    if (f.to) s.near(f.to, a).y -= 0.9;
    else a.set(0.1, 0.25, 1);
    a.normalize();
    reach(0.1 + a.x * 0.4, 0.92 + a.y * 0.4, max(a.z, 0.1) * 0.4 + 0.03, f.id === 'catch' ? 0.05 + 0.5 * smooth(f.t, 0.16, 0.24) : 0.7 + 0.2 * find);
    L.fingers.copy(a);
    L.palm.set(0, -1, 0.1);
    L.elbow.set(1, -0.4, -0.5);
    o.chest.y += -0.32 * k;
    o.neck.y += 0.16 * k;
    o.look = 1 - 0.6 * k;
  } else if (f.id === 'tacking') {
    // Back over the shoulder, a pat, another pat.
    reach(0.0, 1.0 + 0.02 * find, -0.13, 0.25);
    L.palm.set(0, 0, 1);
    L.fingers.set(-0.9, -0.3, 0);
    L.elbow.set(0.7, 0.9, 0.3);
    o.chest.y += 0.25 * k;
    o.head.y += 0.4 * k;
    o.head.x += 0.1 * k;
  } else if (f.id === 'ladder') {
    if (f.to) s.near(f.to, a);
    else a.set(0.1, 0.9, 0.3);
    reach(clamp(a.x, -0.25, 0.35), 1.02 - 0.32 * smooth(f.t, 0.05, 0.4), clamp(a.z, -0.3, 0.36), 0.05);
    L.palm.set(a.x, 0, max(0.2, a.z));
    L.fingers.set(0, 1, 0);
  } else if (f.id === 'bell') {
    // Holding it on.
    L.to(0.14, 1.2 + 0.012 * sin(s.time * 27), 0.12, 0.65, true);
    L.fingers.set(-0.45, 0.8, 0);
    L.palm.set(-0.4, -0.4, -1);
    L.elbow.set(1, -0.1, 0.4);
    o.bellTilt.set(-0.16 + 0.05 * sin(s.time * 23), 0, 0.07 * sin(s.time * 19));
    o.head.x += 0.12;
  } else if (f.id === 'bias') {
    // Wound up to turn, and there is nothing to turn against: the coat goes round, and comes back.
    const n = sin(f.t * 15) * k;
    o.hips.y += 0.5 * n;
    o.chest.y += 0.85 * n;
    o.head.y -= 0.7 * n;
    for (const l of o.legs) {
      l.fwd = lerp(l.fwd, 1.25 + 0.3 * n * l.side, k);
      l.bend = lerp(l.bend, 1.7, k);
    }
    L.set(lerp(L.fwd, 0.5 + 0.8 * n, k), lerp(L.out, 0.7, k), lerp(L.bend, 0.7, k), 0.2);
  } else if (f.id === 'running') {
    // All the wind-up and none of the going.
    o.pitch += 0.26 * k;
    o.hipsAt.y -= 0.05 * k;
    o.chest.x += 0.2 * k;
    L.set(lerp(L.fwd, -0.9, k), lerp(L.out, 0.35, k), lerp(L.bend, 0.2, k), 0.6);
  } else if (f.id === 'plumb') {
    // Tail up, like a duck.
    o.pitch += 1.5 * k;
    for (const l of o.legs) l.set(-0.2 + 0.5 * sin(s.time * 21 + l.side), 0.4, 0.2, 0.05);
    for (const h of o.arms) h.set(2.6, 0.2, 0.15, 0.05);
  } else if (f.id === 'toll') {
    // A knuckle on the hat. It goes 'tock'.
    reach(0.16, 1.24, 0.14 - 0.05 * max(0, find), 1);
    L.fingers.set(-0.8, 0.4, -0.2);
    L.palm.set(0, -0.2, -1);
    o.bellTilt.set(-0.05 * k, 0, -0.09 * find);
    o.look = 1 - k;
  } else if (f.id === 'wick') {
    // A hand cupped about nothing, and a breath on it.
    o.staff(lerp(-0.25, -0.1, k), lerp(0.62, 0.6, k), lerp(0.05, 0.22, k), 0.08, 1, 0.12, -0.08);
    reach(0.05, 1.12, 0.27, 0.35);
    L.palm.set(-1, 0, -0.1);
    L.fingers.set(-0.1, 1, 0.1);
    o.head.x += 0.05 * k;
    o.neck.y -= 0.2 * k;
    o.look = 1 - k;
  }
}
