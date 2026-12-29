import * as T from 'three';
import type { Joints } from './model';
import { Arm, clamp, damp, frame, Leg, MoveBlend, Pose, REST, smooth, TurnBlend, twoBone } from './pose';

const side = ['L', 'R'] as const;
const e = new T.Euler(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  back = new T.Quaternion(),
  p = new T.Vector3(),
  v = new T.Vector3(),
  ax = new T.Vector3(),
  ay = new T.Vector3(),
  az = new T.Vector3(),
  ONE = new T.Vector3(1, 1, 1),
  m = new T.Matrix4();

/** A joint whose rotation is blended. */
class Bend {
  private blend = new TurnBlend();
  goal = new T.Quaternion();
  constructor(readonly joint: T.Object3D) {}
  step(jumped: boolean, half: number, dt: number) {
    this.joint.quaternion.copy(this.blend.step(this.goal, jumped, half, dt));
  }
  snap() {
    this.blend.snap();
  }
}

/** Puts a Pose onto the model: trunk first, then limbs worked out from where the trunk really is. */
export class Body {
  /** Turns and stretches everything about any point. Its space is the node's, upright. */
  readonly figure = new T.Group();
  /** In the left fist. */
  readonly palm = new T.Object3D();
  /** From hip to knee, in the hips' space, for the skirt. */
  readonly thighs = [new T.Vector3(), new T.Vector3()] as const;

  private trunk: Record<'hips' | 'chest' | 'neck' | 'head', Bend>;
  private arms: { up: Bend; fore: Bend; hand: Bend; fingers: T.Object3D; tips: T.Object3D; curl: number }[];
  private legs: { up: Bend; shin: Bend; foot: Bend }[];
  private tilt = new TurnBlend();
  private lean = new MoveBlend();
  private sway = new MoveBlend();
  private crookAt = new MoveBlend();
  private crookTurn = new TurnBlend();
  private hatAt = new MoveBlend();
  private hatTurn = new TurnBlend();
  private hatRest = { at: new T.Vector3(), turn: new T.Quaternion() };
  private choke = 0;
  private stretch = 1;
  private drop = 0;
  private lens = 0;
  private lids = [0, 0];
  private shoulder: number;
  private held = '';
  private belled = false;
  /** Node-space matrices, as posed. */
  private inFigure = new T.Matrix4();
  private inHips = new T.Matrix4();
  private inChest = new T.Matrix4();
  private inHead = new T.Matrix4();

  constructor(node: T.Object3D, root: T.Object3D, private j: Joints) {
    node.add(this.figure);
    this.figure.add(root);
    // These two change hands, so they are placed from the node.
    node.add(j.crook, j.hat);
    this.hatRest.at.copy(j.hat.position);
    this.hatRest.turn.copy(j.hat.quaternion);
    this.trunk = { hips: new Bend(j.hips), chest: new Bend(j.chest), neck: new Bend(j.neck), head: new Bend(j.head) };
    this.arms = side.map((s) => ({
      up: new Bend(j[`arm${s}`]),
      fore: new Bend(j[`fore${s}`]),
      hand: new Bend(j[`hand${s}`]),
      fingers: j[`fingers${s}`],
      tips: j[`tips${s}`],
      curl: 0.35,
    }));
    this.legs = side.map((s) => ({
      up: new Bend(j[`leg${s}`]),
      shin: new Bend(j[`shin${s}`]),
      foot: new Bend(j[`foot${s}`]),
    }));
    this.shoulder = j.armL.position.y;
    this.palm.position.set(-REST.fist[0], REST.fist[1], 0);
    j.handL.add(this.palm);
    j.hips.rotation.order = 'YXZ';
  }
  snap() {
    for (const b of Object.values(this.trunk)) b.snap();
    for (const a of this.arms) for (const b of [a.up, a.fore, a.hand]) b.snap();
    for (const l of this.legs) for (const b of [l.up, l.shin, l.foot]) b.snap();
    for (const b of [this.tilt, this.lean, this.sway, this.crookAt, this.crookTurn, this.hatAt, this.hatTurn]) b.snap();
  }
  /** `jumped`: this pose has nothing to do with the last one, so fade between them over `half`. */
  apply(o: Pose, jumped: boolean, half: number, dt: number) {
    const { j, figure, trunk } = this;
    // A blow starts in the arm; the body catches up a frame or two later.
    const limbs = half;
    half = Math.max(half, 0.026);
    /* the whole of it */
    if (o.tilt) q.copy(o.tilt);
    else q.setFromEuler(e.set(o.pitch, o.spin, o.roll, 'YXZ'));
    this.stretch += (o.stretch - this.stretch) * damp(26, dt);
    const tall = this.stretch,
      wide = 1 / Math.sqrt(tall);
    figure.scale.set(wide, tall, wide);
    v.set(0, -o.pivot, 0).multiply(figure.scale).applyQuaternion(q);
    v.y += o.pivot;
    figure.quaternion.copy(this.tilt.step(q, jumped, half, dt));
    figure.position.copy(this.lean.step(v, jumped, half, dt));
    this.inFigure.compose(figure.position, figure.quaternion, figure.scale);

    /* trunk */
    for (const k of ['hips', 'chest', 'neck', 'head'] as const) {
      const r = o[k];
      trunk[k].goal.setFromEuler(e.set(r.x, r.y, r.z, 'YXZ'));
      trunk[k].step(jumped, half, dt);
    }
    j.hips.position.copy(this.sway.step(o.hipsAt, jumped, half, dt));
    j.hips.position.y += REST.hips;
    this.settle(o, dt);
    this.inHips.compose(j.hips.position, j.hips.quaternion, ONE).premultiply(this.inFigure);
    this.inChest.compose(j.chest.position, j.chest.quaternion, ONE).premultiply(this.inHips);
    this.inHead.compose(j.neck.position, j.neck.quaternion, ONE).premultiply(this.inChest);
    this.inHead.multiply(m.compose(j.head.position, j.head.quaternion, ONE));

    for (let i = 0; i < 2; i++) this.leg(i, o.legs[i], jumped, limbs, dt);
    this.arm(1, o.arms[1], o, jumped, limbs, dt);
    this.crook(o, jumped, limbs, dt);
    if (o.both !== null && o.crook === 'hand') {
      // The left fist closes on the shaft where it really is.
      const L = o.arms[0],
        shaft = v.set(0, 1, 0).applyQuaternion(j.crook.quaternion);
      L.to(0, 0, 0, 1);
      L.at.copy(j.crook.position).addScaledVector(shaft, o.both - this.choke);
      L.grip.copy(shaft);
    }
    this.arm(0, o.arms[0], o, jumped, limbs, dt);
    this.hat(o, limbs, dt);

    /* face and hands */
    this.lens += ((o.lens ? 1 : 0) - this.lens) * damp(20, dt);
    j.lens.scale.setScalar(Math.max(0.001, this.lens));
    for (let i = 0; i < 2; i++) {
      const shut = Math.max(o.lids, i ? o.squint : 0);
      this.lids[i] += (shut - this.lids[i]) * damp(38, dt);
      j[`lid${side[i]}`].scale.y = Math.max(0.001, this.lids[i]);
    }
  }
  /** Knees only stretch so far: sink until the planted feet can be reached. */
  private settle(o: Pose, dt: number) {
    const { j } = this,
      long = REST.thigh + REST.shin - 0.004;
    let need = 0;
    m.compose(j.hips.position, j.hips.quaternion, ONE).premultiply(this.inFigure);
    for (let i = 0; i < 2; i++) {
      const l = o.legs[i];
      if (!l.plant) continue;
      p.copy(j[`leg${side[i]}`].position).applyMatrix4(m);
      this.ankle(l, v);
      const flat = (p.x - v.x) ** 2 + (p.z - v.z) ** 2;
      need = Math.max(need, p.y - v.y - Math.sqrt(Math.max(0.01, long * long - flat)));
    }
    this.drop += (Math.min(need, 0.2) - this.drop) * damp(need > this.drop ? 40 : 14, dt);
    j.hips.position.y -= this.drop;
  }
  /** Where the ankle must be for the boot to stand as asked: it rolls over the ball or the heel. */
  private ankle(l: Leg, out: T.Vector3) {
    const ahead = l.pitch > 0 ? 0.085 : -0.05;
    const c = Math.cos(l.pitch),
      s = Math.sin(l.pitch);
    // From the pivot back to the ankle, turned by the pitch.
    const y = REST.ankle * c + ahead * s,
      z = REST.ankle * s - ahead * c + ahead;
    return out.set(l.at.x + Math.sin(l.yaw) * z, l.at.y + y, l.at.z + Math.cos(l.yaw) * z);
  }
  private leg(i: number, l: Leg, jumped: boolean, half: number, dt: number) {
    const { up, shin, foot } = this.legs[i];
    if (l.plant) {
      m.copy(this.inHips).invert();
      this.ankle(l, p).applyMatrix4(m);
      ax.copy(l.knee).transformDirection(m);
      const bend = twoBone(up.joint.position, p, REST.thigh, REST.shin, ax, 1, up.goal);
      shin.goal.setFromEuler(e.set(bend, 0, 0));
      back.setFromRotationMatrix(m);
      foot.goal.setFromEuler(e.set(l.pitch, l.yaw, 0, 'YXZ')).premultiply(back);
      foot.goal.premultiply(q.multiplyQuaternions(up.goal, shin.goal).invert());
    } else {
      up.goal.setFromEuler(e.set(-l.fwd, l.side * l.twist, l.side * l.out, 'XZY'));
      shin.goal.setFromEuler(e.set(l.bend, 0, 0));
      foot.goal.setFromEuler(e.set(l.toe, 0, 0));
    }
    up.step(jumped, half, dt);
    shin.step(jumped, half, dt);
    foot.step(jumped, half, dt);
    this.thighs[i].set(0, -REST.thigh, 0).applyQuaternion(up.joint.quaternion);
  }
  private arm(i: number, a: Arm, o: Pose, jumped: boolean, half: number, dt: number) {
    const { up, fore, hand, fingers, tips } = this.arms[i],
      s = a.side,
      holding = i === 1 && o.crook === 'hand';
    if (a.reach || holding) {
      m.copy(this.inChest).invert();
      if (a.local) {
        // Given in the body's own upright space: bring it along with the tilt.
        a.at.applyMatrix4(this.inFigure);
        for (const d of [a.elbow, a.grip, a.palm, a.fingers]) if (d.lengthSq()) d.transformDirection(this.inFigure);
      }
      if (holding) {
        if (a.local) o.aim.transformDirection(this.inFigure);
        if (a.local) o.barb.transformDirection(this.inFigure);
        a.grip.copy(o.aim);
      }
      const at = p.copy(a.at).applyMatrix4(m);
      // Shoulders lift to reach above the head.
      const lift = 0.04 * smooth(at.y, 0.3, 0.55);
      const elbow = a.elbow.transformDirection(m),
        root = up.joint.position,
        wrist = v;
      root.y = this.shoulder + lift;
      const grip = a.grip.lengthSq() > 0 && az.copy(a.grip).transformDirection(m);
      const flat = !grip && a.fingers.lengthSq() > 0;
      // The hand's turn depends on the forearm and the forearm on where the hand puts the wrist: twice round settles it.
      ay.subVectors(root, at).normalize();
      let bend = 0;
      for (let pass = 0; pass < 3; pass++) {
        if (grip) {
          az.copy(a.grip).transformDirection(m);
          frameZ(az, a.fingers.lengthSq() ? ay.copy(a.fingers).transformDirection(m).negate() : ay, q2);
        } else if (flat) {
          ay.copy(a.fingers).transformDirection(m).negate();
          ax.copy(a.palm).transformDirection(m).multiplyScalar(-s);
          frame(ay, ax.cross(ay), q2);
        } else q2.multiplyQuaternions(up.goal, fore.goal);
        wrist.copy(at).sub(ax.copy(a.hold).applyQuaternion(q2));
        bend = twoBone(root, wrist, REST.upper, REST.lower, elbow, -1, up.goal);
        fore.goal.setFromEuler(e.set(-bend, 0, 0));
        ay.set(0, 1, 0).applyQuaternion(q.multiplyQuaternions(up.goal, fore.goal));
      }
      if (grip || flat) hand.goal.multiplyQuaternions(q.invert(), q2);
      else hand.goal.identity();
      limit(hand.goal, 1.35);
    } else {
      up.joint.position.y = this.shoulder;
      up.goal.setFromEuler(e.set(-a.fwd, -s * a.twist, s * a.out, 'XZY'));
      fore.goal.setFromEuler(e.set(-a.bend, 0, 0));
      hand.goal.identity();
    }
    up.step(jumped, half, dt);
    fore.step(jumped, half, dt);
    hand.step(jumped, half, dt);
    const arm = this.arms[i];
    arm.curl += (a.curl - arm.curl) * damp(30, dt);
    fingers.rotation.z = -s * arm.curl * 1.45;
    tips.rotation.z = -s * arm.curl * 1.5;
  }
  /** The right fist, in the node's space. */
  private fist(out: T.Vector3) {
    const { j } = this;
    m.copy(this.inChest);
    for (const k of ['armR', 'foreR', 'handR'] as const) m.multiply(mm.compose(j[k].position, j[k].quaternion, ONE));
    return out.set(REST.fist[0], REST.fist[1], 0).applyMatrix4(m);
  }
  private crook(o: Pose, jumped: boolean, half: number, dt: number) {
    const { crook } = this.j,
      moved = o.crook !== this.held;
    this.held = o.crook;
    this.choke += (o.choke - this.choke) * damp(24, dt);
    if (o.crook === 'hand') {
      frame(o.aim, o.barb, q);
      crook.quaternion.copy(this.crookTurn.step(q, jumped || moved, half, dt));
      this.fist(p).addScaledVector(v.set(0, 1, 0).applyQuaternion(crook.quaternion), this.choke);
    } else if (o.crook === 'back') {
      // Through the loop of the scarf, hook up behind the right shoulder.
      q2.setFromRotationMatrix(m.extractRotation(this.inChest));
      frame(v.set(-0.52, 1, -0.1), ax.set(-1, -0.4, -0.3), q).premultiply(q2);
      p.set(0.0, 0.06, -0.19).applyMatrix4(this.inChest);
      crook.quaternion.copy(this.crookTurn.step(q, moved, 0.05, dt));
    } else {
      // Let go: it topples to the right and lies there.
      frame(v.set(-0.5, 0.02 + o.bed[1], 0.86), ax.set(-0.9, 0.1, -0.5), q);
      p.set(-0.42, 0.02 + o.bed[0], 0.05);
      crook.quaternion.copy(this.crookTurn.step(q, moved, 0.09, dt));
    }
    crook.position.copy(this.crookAt.step(p, moved, o.crook === 'floor' ? 0.09 : 0.045, dt));
  }
  private hat(o: Pose, half: number, dt: number) {
    const { hat } = this.j,
      off = o.bell > 0.5,
      moved = off !== this.belled;
    this.belled = off;
    if (off) {
      p.set(0, 1.3, 0).applyMatrix4(this.inFigure);
      q.setFromEuler(e.set(o.bellTilt.x, o.bellTilt.y, o.bellTilt.z)).premultiply(this.figure.quaternion);
    } else {
      p.copy(this.hatRest.at).applyMatrix4(this.inHead);
      q2.setFromEuler(e.set(o.bellTilt.x, o.bellTilt.y, o.bellTilt.z));
      q.setFromRotationMatrix(m.extractRotation(this.inHead)).multiply(this.hatRest.turn).multiply(q2);
    }
    const soft = Math.max(half, 0.04);
    hat.position.copy(this.hatAt.step(p, moved, soft, dt));
    hat.quaternion.copy(this.hatTurn.step(q, moved, soft, dt));
    // Catch a mouthful of air on opening, then settle under the load.
    hat.scale.setScalar(off && moved ? 1.48 : hat.scale.x + ((off ? 1.3 : 1) - hat.scale.x) * damp(18, dt));
  }
}
const mm = new T.Matrix4();
/** Rotation whose Z axis is `z` and whose Y axis leans towards `y`. */
function frameZ(z: T.Vector3, y: T.Vector3, out: T.Quaternion) {
  az.copy(z).normalize();
  ay.copy(y).addScaledVector(az, -y.dot(az));
  if (ay.lengthSq() < 1e-6) ay.set(0, az.z, -az.y);
  ay.normalize();
  ax.crossVectors(ay, az);
  return out.setFromRotationMatrix(m2.makeBasis(ax, ay, az));
}
const m2 = new T.Matrix4();
/** Wrists only turn so far. */
function limit(r: T.Quaternion, most: number) {
  const a = 2 * Math.acos(clamp(Math.abs(r.w)));
  if (a > most) r.slerp(back.identity(), 1 - most / a);
}
