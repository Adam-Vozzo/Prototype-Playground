import * as THREE from 'three';
import { centre, clamp, ground, lerp, smooth } from '../mountain';
import type { RiderPose } from '../rider';
import type { Stamp } from '../snow';
import type { World } from '../world';
import { ARMS, FORMS, type Form, type FormName } from './forms';
import type { Demo, Spot, View } from './lessons';

/**
 * The painted rider as a teacher: stands in any shape from forms.ts, demonstrates slides and turns on
 * real snow, or copies the lean of whoever is practising. It never touches the game's own physics.
 */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LEG = 0.85; // hip to ankle on the model, metres
const ANKLE = v3(-0.03, 0.115, 0);
const PELVIS = v3(-0.08, 0.83, 0); // where the rig puts the hips before we move them

/** A form as a flat list, so any two can be blended. */
type Flat = number[];
const flat = (f: Form): Flat => {
  const d = LEG * Math.cos((f.knee * Math.PI) / 360);
  const hx = f.seat ? f.seat[0] : f.hips * LEG;
  const hy = f.seat ? f.seat[1] : Math.sqrt(Math.max(0.01, d * d - hx * hx - 0.175 ** 2));
  return [hx, hy, f.shift, (f.back * Math.PI) / 180, (f.edge * Math.PI) / 180, f.open, f.look, ...ARMS[f.arms].flat()];
};
const blend = (a: Flat, b: Flat, t: number): Flat => a.map((v, i) => lerp(v, b[i], t));
const FLAT = Object.fromEntries(Object.entries(FORMS).map(([k, f]) => [k, flat(f)])) as Record<FormName, Flat>;

/** Good places to stand and teach. */
const PLACES = { flat: 13, slope: 66, turns: 24 };

export type Scene =
  | { kind: 'demo'; demo: Demo; view: View; wrong?: FormName }
  /** Shows a practice move, seen as if in a mirror. */
  | { kind: 'move'; from: FormName; to: FormName; face: 'front' | 'side' }
  /** Rides by your own lean, -1 heels .. 1 toes. */
  | { kind: 'live' };

export function createInstructor(world: World, calm: boolean) {
  const pose: RiderPose = {
    position: v3(), quaternion: new THREE.Quaternion(), regular: true, crouch: 0, tip: 0, bend: 0, twist: 0, look: 0, velocity: v3(), limp: 0, hips: v3(),
    arms: [{ upper: v3(0, -1, 0), fore: v3(0, -1, 0) }, { upper: v3(0, -1, 0), fore: v3(0, -1, 0) }],
  };
  let scene: Scene = { kind: 'demo', demo: { kind: 'still', form: 'ready' }, view: { turn: 30, up: 1, dist: 3.6, aim: 0.75 } };
  let regular = true;
  let shape: Flat = FLAT.ready;
  let t = 0; // seconds in this scene
  let x = 0;
  let s = PLACES.flat;
  let heading = 0;
  let speed = 0;
  let lean = 0; // the learner's, when live
  let good = false;
  let spin = 0; // dragged round by hand
  let spinTo = 0;
  let cut = true;
  let held = 1; // how far into the main shape a swaying demo is
  const mass = v3(); // sideways from the board to the middle of the body
  let old: { x: number; s: number } | null = null;
  const lens = { turn: 30, up: 1, dist: 3.6, aim: 0.75, span: 1.6 };
  let bearing = 0;
  const eye = v3();
  const at = v3();
  const f = v3();
  const n = v3();
  const upV = v3();
  const rightV = v3();
  const u = v3();
  const r = v3();
  const tmp = v3();
  const basis = new THREE.Matrix4();
  const flip = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI);

  const goTo = (place: number) => {
    s = place;
    x = centre(place);
    old = null;
    cut = true;
    world.fresh();
    world.carve([], x, s);
  };

  /** Where things are heading and which shape to be in, for each kind of scene. */
  const direct = (dt: number): { want: Flat; quick: number; vx: number; vs: number; heading: number } => {
    const m = regular ? 1 : -1;
    const still = (want: Flat, quick = 6) => ({ want, quick, vx: 0, vs: 0, heading: 0 });
    if (scene.kind === 'move') {
      // Show the movement, not just the result: start, move into it, hold, relax.
      const cycle = 4.6;
      const c = t % cycle;
      const k = good ? 1 : smooth(0.5, 1.5, c) * (1 - smooth(4.0, 4.6, c));
      return still(blend(FLAT[scene.from], FLAT[scene.to], k), good ? 6 : 12);
    }
    if (scene.kind === 'live') {
      const e = clamp(lean, -1, 1);
      heading = clamp(heading + e * m * 0.62 * dt, -1.05, 1.05);
      if (Math.abs(e) < 0.2) heading *= Math.exp(-dt * 0.5);
      const v = lerp(4.6, 3.0, Math.abs(heading));
      const want = blend(FLAT.soft, e > 0 ? FLAT.carveToe : FLAT.carveHeel, Math.abs(e));
      return { want, quick: 9, vx: Math.sin(heading) * v, vs: Math.cos(heading) * v, heading };
    }
    const d = scene.demo;
    if (scene.wrong) return still(FLAT[scene.wrong], 7);
    if (d.kind === 'still') {
      if (!d.sway) return still(FLAT[d.form]);
      // Either rock evenly between two shapes, or drop into one and stay a while.
      if (d.even) held = smooth(0.18, 0.82, 0.5 + 0.5 * Math.cos((t * Math.PI * 2) / 4.4));
      else held = smooth(0.7, 1.3, t % 5.6) * (1 - smooth(4.9, 5.5, t % 5.6));
      return still(blend(FLAT[d.sway], FLAT[d.form], held), 9);
    }
    if (d.kind === 'slip') {
      // Chest down the hill on the heel edge, up the hill on the toes. Press to stop, ease to slide.
      const heel = d.edge === 'heel';
      const press = d.hold ? 1 : 0.5 + 0.5 * Math.cos((t * Math.PI * 2) / 5.2);
      const go = smooth(0.45, 0.05, press);
      speed += (go * 1.5 - speed) * Math.min(1, dt * 2.4);
      const want = d.hold ? FLAT[d.hold] : blend(heel ? FLAT.heelEase : FLAT.toeEase, heel ? FLAT.chair : FLAT.toes, press);
      return { want, quick: 8, vx: 0, vs: speed, heading: (heel ? -1 : 1) * m * (Math.PI / 2) };
    }
    if (d.kind === 'drift') {
      // On the heel edge, wandering to one side and back while the hand points the way.
      const w = Math.sin((t * Math.PI * 2) / 9);
      const fwd = w > 0 ? 1 : 0.3;
      const want = blend(FLAT.heelEase, FLAT.point, smooth(-0.3, 0.5, w));
      return { want, quick: 5, vx: -m * w * 1.5 * fwd, vs: 0.55, heading: -m * (Math.PI / 2 - 0.35 * smooth(-0.2, 0.8, w)) };
    }
    // Linked turns. The edge leads and the heading follows.
    const w = (Math.PI * 2) / (d.slow ? 9.5 : 7);
    const swing = d.slow ? 1.05 : 0.95;
    const e = Math.cos(t * w);
    const k = Math.sign(e) * smooth(0.05, 0.75, Math.abs(e));
    const hd = Math.sin(t * w) * swing;
    const v = (d.slow ? 3.0 : 4.2) * (1 - 0.22 * Math.abs(Math.sin(t * w)));
    const toe = k * m;
    return { want: blend(FLAT.soft, toe > 0 ? FLAT.carveToe : FLAT.carveHeel, Math.abs(toe)), quick: 10, vx: Math.sin(hd) * v, vs: Math.cos(hd) * v, heading: hd };
  };

  const snowNormal = () => {
    const e = 0.5;
    return n.set(-(ground(x + e, s) - ground(x - e, s)) / (2 * e), 1, (ground(x, s + e) - ground(x, s - e)) / (2 * e)).normalize();
  };

  const place = (hd: number, vx: number, vs: number) => {
    const m = regular ? 1 : -1;
    const [hx, hy, shift, back, edge, open, look, ...arms] = shape;
    // The board lies on the snow, then tips onto an edge from there.
    const fx = Math.sin(hd);
    const fs = Math.cos(hd);
    const pitch = (ground(x + fx * 0.6, s + fs * 0.6) - ground(x - fx * 0.6, s - fs * 0.6)) / 1.2;
    f.set(fx, pitch, -fs).normalize();
    upV.set(0, 1, 0).addScaledVector(f, -f.y).normalize();
    rightV.crossVectors(f, upV).normalize();
    snowNormal();
    const slope = Math.atan2(n.dot(rightV), n.dot(upV));
    const roll = slope + edge * m;
    u.copy(upV).multiplyScalar(Math.cos(roll)).addScaledVector(rightV, Math.sin(roll));
    r.crossVectors(f, u);
    basis.makeBasis(r, u, tmp.copy(f).negate());
    pose.quaternion.setFromRotationMatrix(basis);
    if (!regular) pose.quaternion.multiply(flip);
    const bite = Math.abs(edge);
    pose.position.set(x, ground(x, s) - 0.012 - 0.03 * Math.min(1, bite * 2) + 0.135 * Math.sin(bite), -s);
    pose.velocity.set(vx, 0, -vs);
    pose.regular = regular;
    // Bodies stack over the edge by gravity, however the board is tipped, so undo its roll.
    const tilt = roll * m;
    const c = Math.cos(tilt);
    const sn = Math.sin(tilt);
    const breathe = calm ? 0 : Math.sin(t * 1.7) * 0.004;
    const bx = hx;
    const by = hy + 0.03 + breathe;
    pose.hips!.set(ANKLE.x + bx * c - by * sn - PELVIS.x, ANKLE.y + bx * sn + by * c - PELVIS.y, (-shift * 0.22 + 0.02) * m);
    pose.crouch = 0;
    pose.tip = back - tilt;
    pose.bend = -shift * 0.24 * m; // leans the back along the board with the hips
    pose.twist = open;
    pose.look = look;
    [0, 1].forEach((i) => {
      // forms.ts lists the front arm first; the rig wants left first.
      const a = arms.slice((regular ? i : 1 - i) * 6, (regular ? i : 1 - i) * 6 + 6);
      const set = (o: THREE.Vector3, ax: number, ay: number, az: number) => o.set((ax * c - ay * sn) * m, ax * sn + ay * c, az).normalize();
      set(pose.arms[i].upper, a[0], a[1], a[2]);
      set(pose.arms[i].fore, a[3], a[4], a[5]);
    });
  };

  const marks = (dt: number, hd: number, v: number, sideways: boolean) => {
    const edge = shape[4];
    const bite = Math.abs(edge);
    const fx = Math.sin(hd);
    const fs = Math.cos(hd);
    const stamps: Stamp[] = [{ x0: x - fx * 0.66, s0: s - fs * 0.66, x1: x + fx * 0.61, s1: s + fs * 0.61, half: 0.145, depth: 0.05 + 0.10 * bite, lip: 0, side: 0 }];
    if (old && !sideways) {
      const gap = Math.hypot(x - old.x, s - old.s);
      if (gap > 0.001 && gap < 2) stamps.push({ x0: old.x, s0: old.s, x1: x, s1: s, half: 0.10 + 0.03 * bite, depth: 0.05 + 0.26 * bite, lip: 0.02 + 0.13 * bite, side: Math.sign(edge) * (regular ? 1 : -1) });
    }
    old = { x, s };
    world.carve(stamps, x, s);
    // A little snow comes off the working edge.
    const work = sideways ? clamp(v / 1.5) * 0.5 : clamp(bite * 1.6) * clamp(v / 5) * 0.7;
    if (work > 0.06 && dt > 0) {
      const down = sideways ? v3(0, 0, -1) : v3(Math.cos(hd), 0, Math.sin(hd)).multiplyScalar(-Math.sign(edge || 1) * (regular ? 1 : -1));
      for (const k of sideways ? [-0.45, 0, 0.45] : [-0.35])
        world.powder.emit({
          at: v3(x + fx * k + down.x * 0.14, ground(x, s) + 0.05, -s - fs * k + down.z * 0.14), spread: 0.18, jitter: 0.5, size: 0.05 + 0.04 * work, life: 0.9, dense: 0.35 + 0.3 * work,
          velocity: down.multiplyScalar(0.6 + 1.2 * work).add(v3(0, 0.6 + 0.9 * work, 0)), puffs: dt * 130 * work, crumbs: dt * 90 * work,
        });
    }
  };

  let room = 1;
  const film = (dt: number, camera: THREE.PerspectiveCamera, aspect: number, free: number, hd: number) => {
    const m = regular ? 1 : -1;
    let v: View;
    if (scene.kind === 'demo') v = scene.view;
    else if (scene.kind === 'live') v = { turn: -90, up: 1.75, dist: 4.6, aim: 0.65 };
    // The learner sees themselves in a mirror, so film from where the screen would be.
    else v = scene.face === 'front' ? { turn: 0, up: 0.95, dist: 3.8, aim: 0.88 } : { turn: 90, up: 0.95, dist: 3.8, aim: 0.88 };
    const k = cut ? 1 : 1 - Math.exp(-dt * 4.5);
    for (const key of ['turn', 'up', 'dist', 'aim', 'span'] as const) lens[key] += ((v[key] ?? 1.6) - lens[key]) * k;
    room += (free - room) * k;
    spin += (spinTo - spin) * (cut ? 1 : 1 - Math.exp(-dt * 12));
    // Following a turning rider, look down the hill rather than swinging with the nose.
    const moving = scene.kind === 'live' || (scene.kind === 'demo' && scene.demo.kind === 'turns' && !scene.wrong);
    const want = moving ? hd * 0.12 : hd;
    bearing += (want - bearing) * k;
    const a = ((lens.turn + spin) * Math.PI) / 180;
    const cx = Math.cos(bearing) * m;
    const cz = Math.sin(bearing) * m;
    const nx = Math.sin(bearing);
    const nz = -Math.cos(bearing);
    // Tall, narrow pictures need a little more room, and more again when words cover the bottom of them.
    const dist = Math.max(lens.dist * (1 + 0.42 * clamp((1.0 - aspect) / 0.55)) * clamp(0.66 / room, 1, 1.9), lens.span / (0.65 * aspect));
    const px = pose.position.x;
    const pz = pose.position.z;
    const gy = ground(x, s);
    eye.set(px + (cx * Math.cos(a) + nx * Math.sin(a)) * dist, 0, pz + (cz * Math.cos(a) + nz * Math.sin(a)) * dist);
    eye.y = Math.max(ground(eye.x, -eye.z) + 0.35, gy + lens.up);
    // Someone sitting or kneeling is well off to one side of their board, so aim at the body.
    world.rider.joint('chest', tmp).add(world.rider.joint('pelvis', n)).multiplyScalar(0.5);
    if (tmp.distanceTo(pose.position) < 3) mass.lerp(tmp.sub(pose.position).setY(0).multiplyScalar(0.6), k);
    eye.add(mass);
    at.set(px, gy + lens.aim, pz).add(mass);
    camera.position.copy(eye);
    camera.lookAt(at);
    if (Math.abs(camera.fov - 36) > 0.01) {
      camera.fov = 36;
      camera.updateProjectionMatrix();
    }
    cut = false;
  };

  const SPOTS: Record<Spot, () => THREE.Vector3> = (() => {
    const joint = (name: string) => world.rider.joint(name, v3());
    const side = (front: boolean) => (front === regular ? 'L' : 'R');
    const deck = (lx: number, z: number) => v3(lx, 0.07, z * (regular ? 1 : -1)).applyMatrix4(world.rider.group.matrix);
    return {
      head: () => joint('head'),
      chest: () => joint('chest'),
      hips: () => joint('pelvis'),
      kneeFront: () => joint(`knee${side(true)}`),
      kneeBack: () => joint(`knee${side(false)}`),
      handFront: () => joint(`wrist${side(true)}`),
      handBack: () => joint(`wrist${side(false)}`),
      footFront: () => deck(0, -0.27),
      footBack: () => deck(0, 0.27),
      nose: () => deck(0, -0.72),
      tail: () => deck(0, 0.72),
      toeEdge: () => deck(0.135, -0.48),
      heelEdge: () => deck(-0.135, -0.48),
    };
  })();

  return {
    pose,
    /** True while the rider is in the shape the labels describe. */
    get inShape() {
      return scene.kind !== 'demo' || scene.demo.kind !== 'still' || !scene.demo.sway || scene.demo.even || held > 0.6;
    },
    get at() {
      return { x, s };
    },
    /** Change what is being shown. Standing scenes blend into each other; new places cut. */
    play(next: Scene, asRegular: boolean) {
      const spot = (q: Scene) => (q.kind === 'live' ? 'turns' : q.kind === 'demo' && !q.wrong && q.demo.kind === 'turns' ? 'turns' : q.kind === 'demo' && !q.wrong && (q.demo.kind === 'slip' || q.demo.kind === 'drift') ? 'slope' : 'flat');
      const place = spot(next);
      const moved = place !== spot(scene) || (place !== 'flat' && next.kind !== scene.kind);
      const flipped = asRegular !== regular;
      scene = next;
      regular = asRegular;
      t = 0;
      speed = 0;
      good = false;
      spinTo = 0;
      spin = ((spin + 180) % 360 + 360) % 360 - 180;
      if (moved || flipped || (place !== 'flat' && old === null)) {
        heading = 0;
        goTo(PLACES[place]);
        shape = direct(0).want;
      }
    },
    /** Hold the finished shape while the learner has it right. */
    praise(on: boolean) {
      good = on;
    },
    steer(e: number) {
      lean = e;
    },
    turnBy(deg: number) {
      spinTo += deg;
    },
    /** `free` is the share of the picture's height with no words over it. */
    update(dt: number, camera: THREE.PerspectiveCamera, aspect: number, free = 1) {
      t += dt;
      const d = direct(dt);
      const k = 1 - Math.exp(-dt * d.quick);
      shape = shape.map((v, i) => v + (d.want[i] - v) * k);
      x += d.vx * dt;
      s += d.vs * dt;
      // Stay on the ridable line, and start again before the canyon.
      x += (centre(s) - x) * dt * 0.25;
      const moving = Math.hypot(d.vx, d.vs);
      if (s > (scene.kind === 'demo' && scene.demo.kind === 'slip' ? 100 : 142)) {
        const back = scene.kind === 'live' || (scene.kind === 'demo' && scene.demo.kind === 'turns') ? PLACES.turns : PLACES.slope;
        goTo(back);
      }
      const across = scene.kind === 'demo' && (scene.demo.kind === 'slip' || scene.demo.kind === 'drift');
      place(d.heading, d.vx, d.vs);
      marks(dt, d.heading, moving, across);
      film(dt, camera, aspect, free, d.heading);
    },
    /** World position of something a label can point to. Call after rendering. */
    spot: (name: Spot) => SPOTS[name](),
  };
}
export type Instructor = ReturnType<typeof createInstructor>;
