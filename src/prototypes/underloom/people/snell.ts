import * as T from 'three';
import { Arm, Cue, drift, Hands, Rota, Stance, stand, turn, type MakeActing, type Pose } from './acting';
import { ease, reach, Spring, toward } from './figure';
import { cutOut, dressed } from './snell-body';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const SIDES = ['L', 'R'] as const;
const COAT = ['coat', 'coatH', 'coatL', 'coatR', 'coatSL', 'coatSR', 'slvL', 'slvR', 'cufL', 'cufR'];
const GLOVE = (k: string) => ['glov' + k, ...[0, 1, 2, 3].flatMap((i) => [`gf${k}${i}`, `gg${k}${i}`])];
/** Index, middle, little, and the thumb last. */
const ORDER = [1, 2, 3, 0];
/** Seconds: to bring the hands up, for each finger, and to draw the whole glove off; the first glove and the second. */
const TUG = [
  [1, 0.72, 1],
  [0.7, 0.36, 0.8],
] as const;
/** The hat goes first; then eight buttons; and it is off his shoulders at SHED. */
const HATLESS = 2.2,
  SHED = HATLESS + 3.9;
const OFF = TUG.map(([a, b, c]) => a + b * 4 + c);

/** Goes from 0 to 1 at one steady speed, and back: nothing he does is hurried by how it began. */
class Ramp {
  k = 0;
  step(dt: number, on: boolean, seconds: number, back = seconds) {
    return (this.k = Math.max(0, Math.min(1, this.k + (on ? dt / seconds : -dt / back))));
  }
}
const part = (k: number, from: number, to: number) => ease((k - from) / (to - from));

/** Him, once what he is dressed in has been cut (snell-body.ts). */
export const ready = async () => (await cutOut(), snell);

/**
 * Mr Snell. He keeps still. The head finds you and stays on you, the rest of him comes round after it, and he does one thing at a
 * time. Hands folded, elbows out; a bow is from the ankles; he shuts his eyes while a bell rings.
 *
 * Looks: 'tea' (seated, with a cup), 'umbrella', 'bare' (no hat, coat or gloves). What he begins he finishes, whatever is said
 * meanwhile, and it stays done until `wear` is called: 'sit' (until 'stand'), 'uncoat' (hat and coat, 7 s), 'unglove' (8 s, after the coat). For a fight: tools/underloom/Snell/build.py lists every part.
 */
export const snell: MakeActing = (fig, look) => {
  dressed(fig);
  const { node, bones: b } = fig;
  const arm = (k: 'L' | 'R', s: number) => new Arm(b.root, b['arm' + k], b['fore' + k], b['hand' + k], 0.5, 0.48, V(-s * 0.03, -0.1, 0), V(s, 0, -0.3)),
    hands = new Hands([arm('L', 1), arm('R', -1)]),
    hand = hands.to.bind(hands);
  const jobs = new Rota<'still' | 'edge' | 'hat' | 'hem'>([
    ['still', 13],
    ['edge', 6],
    ['still', 9],
    ['hat', 3.4],
    ['still', 11],
    ['hem', 4],
  ]);
  const stance = new Stance(node, b.root, [V(0.042, 0.085, -0.01), V(-0.042, 0.085, -0.01)], 0.6, 0.05, 0.42),
    tails = new Spring(26, 3.6),
    brim = new Spring(60, 6),
    tapes = new Spring(30, 2.6),
    pouring = new Cue(),
    folding = new Cue();
  const slow = { hat: new Ramp(), bow: new Ramp(), sit: new Ramp(), open: new Ramp(), measure: new Ramp(), height: new Ramp(), duck: new Ramp(), umb: new Ramp() };
  const at = V(0, 0, 0),
    to = V(0, 0, 0),
    tip = V(0, 0, 0),
    knee = V(0, 0, 1),
    up = V(0, 1, 0),
    front = V(0, 0, 1),
    side = V(1, 0, 0),
    lean = V(0, 1, 0);
  let look_ = look ?? 'coat',
    seated = look === 'tea',
    bareL = look === 'bare',
    bareR = look === 'bare',
    coat = look !== 'bare',
    hatted = look !== 'bare',
    face = 0,
    headY = 0,
    headX = 0,
    lid = 0,
    blink = 4,
    sip = 0,
    roof = 0,
    turning = false,
    /** Seconds into taking them off, and how much his hands are given to it. */
    coatT = 0,
    gloveT = 0,
    coatW = 0,
    gloveW = 0,
    ducking = false;
  const reachFor = V(0, 0, 0);
  if (seated) slow.sit.k = 1;
  if (look === 'umbrella') slow.umb.k = 1;

  // Wrist, which way the fingers point, which way the palm faces.
  const over: Pose = [V(0.075, 1.585, 0.205), V(-1, -0.3, 0.12), V(0, 0.2, -1)],
    under: Pose = [V(0.075, 1.555, 0.175), V(-1, -0.3, 0.16), V(0, 0.2, -1)],
    open: Pose = [V(0.3, 1.52, 0.34), V(0.12, 0.1, 1), V(-0.35, 1, -0.05)],
    show: Pose = [V(0.42, 1.7, 0.42), V(0.5, 0.06, 0.86), V(-0.15, 1, 0)],
    give: Pose = [V(0.12, 1.5, 0.52), V(-0.06, -0.06, 1), V(-0.1, 1, 0)],
    wide: Pose = [V(0.42, 1.56, 0.24), V(0.65, 0, 0.75), V(-0.1, 1, 0.1)],
    cover: Pose = [V(0.17, 2.14, 0.32), V(-0.45, 0.85, 0.1), V(-0.3, 0, -1)],
    heart: Pose = [V(0.14, 1.86, 0.17), V(-0.95, 0.24, 0.05), V(0, 0, -1)],
    pinch: Pose = [V(0, 0, 0), V(-0.15, 1, 0.1), V(-1, 0, 0)],
    lapel: Pose = [V(0.17, 1.92, 0.2), V(-0.6, 0.55, 0.1), V(-0.2, 0, -1)],
    smooth: Pose = [V(0.17, 1.5, 0.2), V(-0.35, -0.9, 0.05), V(0, 0, -1)],
    measure: Pose = [V(0.36, 1.72, 0.5), V(-0.1, 0.25, 1), V(-1, 0, 0)],
    hung: Pose = [V(0.36, 1.66, 0.52), V(-0.1, 0.25, 1), V(-1, 0, 0)],
    mark: Pose = [V(-0.2, 1.24, 0.56), V(-0.9, -0.15, 0.4), V(0, -1, 0)],
    high: Pose = [V(0.3, 2.28, 0.44), V(0.05, 0.1, 1), V(-1, 0, 0)],
    dish: Pose = [V(0.13, 1.4, 0.36), V(-0.35, 0, 0.94), V(0, 1, 0)],
    cloth: Pose = [V(0.1, 1.62, 0.3), V(-0.95, -0.05, 0.3), V(0, 0.1, -1)],
    lap: Pose = [V(0.09, 0.98, 0.3), V(-0.6, -0.35, 0.7), V(0, -1, -0.2)],
    tug: Pose = [V(0.12, 1.72, 0.34), V(-0.42, 0.88, 0.2), V(-0.1, 0.1, -1)],
    pull: Pose = [V(0, 0, 0), V(-1, -0.18, -0.12), V(0, -0.5, -0.86)],
    ear: Pose = [V(0.2, 2.06, 0.36), V(-0.1, 0.95, 0.3), V(-1, 0, -0.2)];

  const strip = (names: string[]) => names.forEach((n) => b[n].scale.setScalar(1e-4));
  const curl = (k: 'L' | 'R', a: number, a2 = a, thumb = a * 0.6) => {
    const s = k === 'L' ? -1 : 1;
    for (const i of [1, 2, 3]) {
      turn(b[`f${k}${i}`], 0, 0, s * a * (1 + 0.06 * i));
      turn(b[`g${k}${i}`], 0, 0, s * a2);
    }
    turn(b[`f${k}0`], 0, 0, s * thumb);
  };
  /** A place on a bone, in the root bone's space. */
  const spot = (o: T.Object3D, x: number, y: number, z: number, out: T.Vector3) => {
    o.updateWorldMatrix(true, false);
    return b.root.worldToLocal(o.localToWorld(out.set(x, y, z)));
  };
  const size = (n: string, k: number) => b[n].scale.setScalar(Math.max(1e-4, k));

  return {
    face: b.head,
    at: V(0, 0.03, 0.15),
    half: 0.42,
    wear(l) {
      look_ = l ?? 'coat';
      seated = l === 'tea';
      coat = l !== 'bare';
      bareL = bareR = l === 'bare';
      hatted = coat;
      gloveT = coatT = 0;
    },
    update(m) {
      const { dt, time: t, game: g } = m;
      if (m.as('sit') > 0.5) seated = true;
      if (m.as('stand') > 0.5) seated = false;
      if (coat && (coatT > 0 || m.as('uncoat') > 0.5)) coatT += dt;
      else if (coatT > 0) coatT = coatT > SHED + 2 ? 0 : coatT + dt;
      if (!(bareL && bareR) && !(coatT > 0 && coatT < SHED + 1.6) && (gloveT > 0 || m.as('unglove') > 0.5)) gloveT += dt;
      else if (bareR && gloveT > 0) gloveT = gloveT > OFF[0] + OFF[1] + 1.4 ? 0 : gloveT + dt;
      coatW += ((coatT > 0 ? 1 : 0) - coatW) * toward(dt, 5);
      gloveW += ((gloveT > 0 && gloveT < OFF[0] + OFF[1] ? 1 : 0) - gloveW) * toward(dt, 5);
      const { hat: raise, bow, sit, open: wideOpen, measure: gauge, height: tall, duck, umb } = slow,
        hatK = raise.step(dt, m.as('hat') > 0.5, 1.5),
        bowK = ease(bow.step(dt, m.as('bow') > 0.5, 1.5)),
        sitK = sit.step(dt, seated, 3, 2.2),
        openK = ease(wideOpen.step(dt, m.as('open') > 0.5, 1.8, 1.2)),
        gaugeK = gauge.step(dt, m.as('measure') > 0.5, 1.8, 1),
        tallK = tall.step(dt, m.as('height') > 0.5, 2.2, 1),
        umbK = ease(umb.step(dt, look_ === 'umbrella' || m.as('umbrella') > 0.4, 1.2)),
        low = part(sitK, 0.28, 0.92),
        pourT = pouring.step(dt, m.as('pour')),
        pour = ease(m.as('pour')),
        busy = Math.max(sitK, umbK, pour, gaugeK, tallK, gloveW, coatW, openK);
      jobs.step(m.talk > 0.5 || busy > 0.1 ? 0 : dt, 1.6);
      if (m.talk > 0.5 || busy > 0.1) jobs.to('still');
      const idle = (1 - m.talk) * (1 - busy);

      /* he comes round at one speed, head first, and never turns his back */
      const want = Math.max(-1.4, Math.min(1.4, m.yaw)) * (1 - low);
      if (Math.abs(want - face) > 0.24 || turning) {
        turning = Math.abs(want - face) > 0.02;
        face += Math.max(-dt * 0.8, Math.min(dt * 0.8, want - face));
      }
      if (stance.step(dt, face, 14)) {
        tails.v += 0.5;
        tapes.v += 0.4;
        if (m.near > 0.05) g.sound.play('step-stone', node.position, { gain: 0.16, pitch: 1.5 });
      }
      if (m.struck) {
        // He doesn't flinch. The hat does.
        brim.v += 1.6;
        tapes.v += 2;
        blink = 0.9;
      }
      // Ducks for every doorway, including those that are high enough.
      if (stance.speed > 0.25 && (roof -= dt) < 0) {
        const s = Math.sin(node.rotation.y + stance.yaw),
          c = Math.cos(node.rotation.y + stance.yaw);
        roof = g.solids.ray(at.set(node.position.x + s * 0.5, node.position.y + 1.6, node.position.z + c * 0.5), up, 2.6) ? 1 : 0.25;
        ducking = roof > 0.5;
      } else if (stance.speed < 0.1) ducking = false;
      const dip = ease(duck.step(dt, ducking, 0.5, 0.8));

      /* one straight line, a little stooped, as a tall person is out of courtesy */
      const near = m.near * (1 - low * 0.5),
        breath = Math.sin(t * 0.9),
        whisper = m.as('whisper'),
        sad = m.as('sad'),
        nod = m.as('nod') * Math.sin(t * 3.4),
        laugh = m.as('laugh'),
        tilt = 0.46 * bowK * (1 - low) + 0.09 * m.as('offer') + 0.05 * m.as('point') + 0.2 * whisper * (1 - low) + 0.05 * hatK + 0.13 * part(tallK, 0.5, 1) + 0.006 * drift(t * 0.5) + 0.02 * brim.x;
      turn(b.root, tilt);
      const hipY = -0.655 * low - 0.17 * openK,
        stoop = 0.05 + 0.07 * near + 0.1 * whisper + 0.3 * dip + 0.05 * sad + 0.3 * bowK * low;
      b.hips.position.y += hipY;
      b.hips.position.z -= 0.09 * low;
      const rise = Math.sin(Math.min(1, low) * Math.PI) * 0.34;
      turn(b.hips, rise + 0.02 * low);
      turn(b.chest, stoop - rise * 0.5 - 0.03 * openK + 0.02 * laugh * Math.sin(t * 7), 0.03 * m.talk * Math.sin(t * 0.7), 0.02 * m.as('shrug'));
      b.chest.scale.set(1 + 0.004 * breath, 1, 1 + 0.006 * breath);

      /* the head finds you, and stays */
      const away = Math.max(-1.1, Math.min(1.1, m.yaw - stance.yaw)),
        // Doing something exact, he looks at it, except when pouring.
        work = Math.max(gloveW * (1 - 0.7 * m.saying), coatT > HATLESS && coatT < HATLESS + 2.4 ? 0.8 * coatW : 0, jobs.of('edge') * idle, 0.6 * gaugeK, 0.7 * tallK),
        sips = sitK > 0.99 ? (sip += dt) % 12 : (sip = 5),
        sipK = part(sips, 0, 1.6) * (1 - part(sips, 3, 4.6)) * low * (1 - m.saying),
        yaw = (away + 0.05 * drift(t * 0.4, 2) * (1 - m.near)) * (1 - work) * (1 - 0.7 * bowK),
        pitch = m.tilt * 0.62 * (1 - work) + 0.42 * work + 0.3 * bowK + 0.3 * sad - 0.1 * laugh - 0.08 * m.as('think') + 0.12 * m.as('fold') + 0.05 * (1 - m.near) + 0.4 * sipK - 0.12 * openK;
      headY += (yaw - headY) * toward(dt, 3.2);
      headX += (pitch - headX) * toward(dt, 3.2);
      const crane = 0.12 * near + 0.2 * whisper + 0.24 * dip + 0.16 * sipK + 0.1 * bowK;
      turn(b.neck, crane + headX * 0.2, headY * 0.3, 0.02 * brim.x);
      turn(b.neck2, crane * 0.4 + headX * 0.2, headY * 0.25);
      turn(
        b.head,
        headX * 0.6 - crane * 1.2 - stoop * 0.6 - tilt * 0.35 * (1 - bowK) + 0.07 * nod + 0.012 * m.saying * Math.sin(t * 3.1),
        headY * 0.45 + 0.1 * m.as('shake') * Math.sin(t * 2.7),
        0.1 * m.as('shrug') + 0.12 * m.as('think') + 0.08 * gaugeK * (1 - work) + 0.05 * jobs.of('edge') * idle,
      );
      // A finger's width, for speaking. Nobody has seen them open.
      const ajar = m.saying * (0.028 + 0.016 * Math.sin(t * 13)) + 0.03 * laugh * (0.6 + 0.4 * Math.sin(t * 7)) + 0.02 * sipK + 0.3 * openK;
      turn(b.billT, -ajar * 0.4);
      turn(b.billB, ajar * 0.6);

      /* eyes: heavy, and shut for as long as a bell is ringing */
      if ((blink -= dt) < 0) blink = 5 + Math.random() * 6;
      const wink = blink < 0.55 ? Math.sin((blink / 0.55) * Math.PI) : 0;
      lid += (Math.max(wink > 0.35 ? 1 : 0, bowK * 0.8, laugh * 0.85, sipK * 0.9, 0.5 * sad, 0.4 * work) - lid) * toward(dt, 9);
      for (const [i, k] of SIDES.entries()) {
        turn(b['lid' + k], 1.15 * lid - 0.22 * near * (1 - lid) - 0.1 * openK);
        turn(b['eye' + k], 0.16 * near, (i ? 1 : -1) * 0.22 * near);
      }

      /* hat: soft, and a beat behind him */
      brim.step(dt, 0);
      turn(b.hatTop, -0.12 * brim.x - 0.1 * (headX - pitch) - 0.05 * tilt, 0, 0.05 * brim.x - 0.06 * (headY - yaw));
      const doff = hatted && coatT > 0 ? coatT : 0,
        lift = Math.max(part(hatK, 0.45, 1), part(doff, 0.6, 1.2)),
        lower = part(doff, 1.15, 2),
        settle = jobs.of('hat') * idle;
      b.hat.position.y += 0.19 * lift;
      b.hat.position.z += 0.1 * lift;
      turn(b.hat, 0.32 * lift + 0.04 * brim.x, 0.09 * settle * Math.sin(Math.min(1, jobs.t / 2.6) * Math.PI), 0.12 * lift);
      if (lower > 0) {
        // Down past his shoulder, and put by.
        b.hat.position.lerp(to.set(-0.42, -0.95, 0.12), lower);
        turn(b.hat, 0.2 * lower, 0, 0.5 * lower);
      }
      if (doff > 2.05) hatted = false;
      if (!hatted) strip(['hat', 'hatTop']);

      /* legs: shut, until they aren't */
      for (const [i, k] of SIDES.entries()) {
        const s = i ? -1 : 1,
          spin = stance.foot(i, at),
          o = b['foot' + k],
          stepT = stance.feet[i].t,
          // Sitting, one foot goes forward and then the other.
          out = i ? part(sitK, 0.42, 0.72) : part(sitK, 0.24, 0.54);
        at.z += 0.36 * out;
        at.y += 0.05 * Math.sin(out * Math.PI);
        at.x += s * (0.52 * openK - 0.006 * out);
        at.applyAxisAngle(side, -tilt);
        knee.set(s * (0.03 + 0.6 * openK), 0.2 * low, 1);
        const q = reach(b.root, b['thigh' + k], b['shin' + k], 0.63, 0.63, at, knee, front);
        o.quaternion.copy(q).invert();
        turn(o, -tilt + (stepT < 1 ? 0.25 * Math.sin(stepT * Math.PI) : 0) + 0.25 * Math.sin(out * Math.PI), spin + s * 0.3 * openK);
      }
      const swing = tails.step(dt, 0);
      tapes.step(dt, 0);
      for (const [i, k] of SIDES.entries()) {
        turn(b['coatS' + k], 0.06 * swing * (i ? 1 : 0.8) + 0.4 * low, 0, (i ? 1 : -1) * 0.02 * swing);
        turn(b['tape' + k], 0.1 * tapes.x - tilt - stoop, 0, (i ? -0.1 : 0.12) * tapes.x);
      }

      /* hands: folded. He keeps them there because of what they look like when he doesn't */
      const seatY = hipY * low;
      const at0 = 1.585 + 0.003 * breath;
      over[0].set(0.075, at0 + 0.03 * laugh * Math.sin(t * 7), 0.205);
      under[0].set(0.075, at0 - 0.03 + 0.03 * laugh * Math.sin(t * 7), 0.175);
      hand(0, over);
      hand(1, under);
      let curlL = 0.3,
        curlR = 0.34;
      if (low > 0.01) {
        lap[0].y = 1.62 + hipY;
        hands.both(lap, low);
      }
      // One of them comes out to help a sentence, opens, and goes back.
      const helps = m.talk * m.saying * part(Math.sin(t * 0.55), 0.25, 0.8) * (1 - busy),
        which = Math.floor((t * 0.55) / (Math.PI * 2)) % 2;
      open[0].y = 1.52 + 0.02 * Math.sin(t * 1.9);
      hand(which, open, helps);
      const lay = (i: number, pose: Pose, k: number, c = 0.12) => {
        hand(i, pose, k);
        if (i) curlR += (c - curlR) * k;
        else curlL += (c - curlL) * k;
      };
      if (helps > 0.01) {
        if (which) curlR -= 0.2 * helps;
        else curlL -= 0.2 * helps;
      }
      lay(1, show, ease(m.as('point')), 0.08);
      lay(1, give, ease(m.as('offer')), 0.1);
      lay(0, wide, ease(m.as('shrug')), 0.1);
      lay(1, wide, ease(m.as('shrug')), 0.1);
      lay(1, cover, laugh, 0.25);
      lay(1, heart, Math.max(sad, bowK), 0.16);
      lay(1, ear, whisper, 0.12);
      if (m.as('think') > 0.01) {
        // Along the bill and back, finding the edge.
        spot(b.billB, 0, -0.05, 0.24 + 0.1 * Math.sin(t * 0.9), pinch[0]).add(to.set(-0.03, -0.17, -0.02));
        pinch[0].x *= -1;
        lay(1, pinch, ease(m.as('think')), 0.35);
      }
      const foldT = folding.step(dt, m.as('fold'));
      if (foldT) {
        // Down the front with both, once, and then folded, which is the end of the matter.
        const k = part(foldT, 0, 0.7) * (1 - part(foldT, 2, 2.7)),
          d = part(foldT, 0.8, 1.9);
        lapel[0].y = 1.95 - 0.12 * d;
        smooth[0].y = 1.7 - 0.26 * d;
        for (const i of [0, 1]) lay(i, d < 0.35 ? lapel : smooth, k * (d < 0.35 ? 1 - d : 1), 0.2);
      }
      const edge = jobs.of('edge') * idle,
        hem = jobs.of('hem') * idle;
      if (edge > 0.01) {
        // The other cuff, between finger and thumb.
        spot(b.foreL, 0, -0.42, 0.05, pull[0]).add(to.set(-0.13, 0.05, 0.05));
        pull[0].x *= -1;
        pull[1].set(-1, -0.25, -0.2);
        lay(1, pull, edge, 0.55 + 0.12 * Math.sin(t * 2.4));
      }
      if (hem > 0.01) {
        lapel[0].y = 1.93 - 0.05 * Math.sin(Math.min(1, jobs.t / 3.4) * Math.PI);
        lay(0, lapel, hem, 0.4);
      }
      if ((hatK > 0 || doff > 0 || settle > 0.01) && hatted) {
        // Finger and thumb on the brim, right hand, and the hat goes with them.
        spot(b.hat, -0.155, 0.01, 0.03, pinch[0]).add(to.set(-0.06, -0.12, 0.03));
        pinch[0].x *= -1;
        pinch[1].set(-0.35, 1, -0.1);
        lay(1, pinch, Math.max(part(hatK, 0, 0.42), part(doff, 0, 0.6) * (1 - part(doff, 1.95, 2.1)), settle), 0.4);
        pinch[1].set(-0.15, 1, 0.1);
      }
      if (gaugeK > 0) {
        const pay = part(gaugeK, 0.35, 1),
          w = 0.06 + 0.3 * pay;
        measure[0].set(w, 1.74 - 0.02 * Math.sin(t * 0.8), 0.46);
        for (const i of [0, 1]) lay(i, measure, part(gaugeK, 0, 0.35), 0.5);
      }

      if (tallK > 0) {
        // Somebody else's height: one hand holds the end up, and the other finds the place.
        lay(0, hung, part(tallK, 0, 0.35), 0.5);
        lay(1, mark, part(tallK, 0.55, 1), 0.2);
      }

      /* tea */
      const teaK = Math.max(part(sitK, 0.9, 1), pour * part(pourT, 0.1, 0.7));
      if (teaK > 0.01) {
        dish[0].set(0.14, 1.46 + seatY * 0.94 + 0.06 * pour * part(pourT, 4.2, 5), 0.34 + 0.1 * pour * part(pourT, 4.2, 5));
        lay(0, dish, teaK, 0.06);
        spot(b.handL, -0.035, -0.12, 0, at);
        stand(b.saucer, b.root, at, up, front);
        size('saucer', teaK);
        at.y += 0.014;
        if (sipK > 0.01) {
          // He is exact about where the end of his bill is.
          spot(b.billB, 0, -0.03, 0.69, tip);
          tip.y -= 0.066;
          at.lerp(tip, sipK);
        }
        stand(b.cup, b.root, at, lean.set(0, 1, -0.22 * sipK), front);
        size('cup', teaK);
        const holds = Math.max(part(sips, -0.6, 0) * (sips < 4.6 ? 1 : 1 - part(sips, 4.6, 5.4)), 0) * low * (1 - pour) * (1 - m.talk * (1 - sipK));
        if (holds > 0.01) {
          pull[0].copy(at).add(to.set(-0.2, 0.05, -0.03));
          pull[0].x *= -1;
          pull[1].set(-1, -0.1, 0.1);
          lay(1, pull, holds, 0.75);
        }
      } else strip(['saucer', 'cup']);
      if (pour > 0.01) {
        // From a height, and without looking.
        const flow = part(pourT, 1.3, 1.6) * (1 - part(pourT, 3.6, 3.8)),
          h = part(pourT, 0.2, 1.1),
          climb = part(pourT, 1.4, 3) * (1 - part(pourT, 3.6, 4.6));
        high[0].set(0.27 - 0.03 * flow, 1.75 + seatY * 0.9 + 0.12 * h + 0.42 * climb, 0.4);
        lay(1, high, pour, 0.9);
        spot(b.handR, 0.03, -0.1, 0, at);
        const pitched = 0.75 * part(pourT, 0.9, 1.5) * (1 - part(pourT, 3.5, 4.1));
        // The handle is in his hand, and the spout is towards the cup.
        front.set(0.92, 0, 0.4);
        at.addScaledVector(front, 0.1).y -= 0.1;
        stand(b.pot, b.root, at, lean.set(0.92 * pitched, 1, 0.4 * pitched), front);
        front.set(0, 0, 1);
        size('pot', pour * h);
        spot(b.pot, 0, 0.124, 0.147, at);
        spot(b.cup, 0, 0.06, 0, tip);
        to.copy(at).sub(tip);
        stand(b.stream, b.root, at, to, front);
        b.stream.scale.set(flow || 1e-4, to.length() * part(pourT, 1.3, 1.5), flow || 1e-4);
        if (flow < 0.02) strip(['stream']);
      } else strip(['pot', 'stream']);

      /* the umbrella */
      if (umbK > 0.01) {
        at.set(-0.27, 2.02 + 0.004 * breath, 0.2);
        const A = hands.arms[1];
        A.keep();
        A.grip(at, lean.set(0.03, 1, 0.02));
        A.mix(umbK);
        curlR += (1.05 - curlR) * umbK;
        spot(b.handR, 0.03, -0.1, 0, at);
        stand(b.umb, b.root, at, lean, front);
        b.umbTop.scale.set(0.12 + 0.88 * umbK, 2 - umbK, 0.12 + 0.88 * umbK);
        turn(b.umbTop, 0, 0.02 * Math.sin(t * 0.4));
      } else strip(['umb', 'umbTop']);

      /* the coat, from the top button down */
      if (coatT > HATLESS && coat) {
        const u = coatT - HATLESS,
          k = coatW * part(u, 0, 0.4),
          n = Math.min(7.999, u / 0.3),
          y = 2.12 - 0.1 * (Math.floor(n) + ease((n % 1) * 2 - 1)),
          off = part(u, 2.6, 3.9),
          back = part(u, 2.3, 2.8);
        lapel[0].set(0.09, y - 0.04, 0.24);
        for (const i of [0, 1]) {
          lay(i, lapel, k * (1 - part(u, 2.3, 2.7)), 0.5 + 0.2 * Math.sin(u * 21));
          smooth[0].set(0.26, 1.46, -0.16);
          lay(i, smooth, k * back, 0.2);
        }
        // Off the shoulders and down behind him, sleeves last.
        for (const s of SIDES) {
          b['slv' + s].position.y -= 0.46 * off;
          b['cuf' + s].position.y -= 0.5 * off;
          b['slv' + s].scale.setScalar(1 + 0.12 * off);
        }
        b.coat.position.y -= 0.5 * off;
        b.coat.position.z -= 0.24 * off;
        b.coat.scale.set(1 + 0.25 * off, 1 - 0.3 * off, 1 + 0.35 * off);
        b.coatH.position.y -= 0.42 * off;
        b.coatH.position.z -= 0.2 * off;
        b.coatH.scale.set(1 + 0.15 * off, 1, 1 + 0.3 * off);
        for (const s of SIDES) {
          b['coat' + s].position.y -= 0.36 * off;
          b['coat' + s].position.z -= 0.16 * off;
          b['coatS' + s].position.y -= 0.24 * off;
          b['coatS' + s].position.z -= 0.12 * off;
        }
        if (coatT > SHED) coat = false;
      }
      if (!coat) strip(COAT);
      const carry = coat ? 0 : part(coatT, SHED - 0.1, SHED + 0.3) * (1 - part(coatT, SHED + 1.5, SHED + 1.9));
      if (carry > 0.01) {
        // Folded, over his arm, and laid beside the hat.
        lay(0, cloth, carry, 0.3);
        smooth[0].set(0.36, 1.3, 0.06);
        lay(0, smooth, carry * part(coatT, SHED + 0.8, SHED + 1.4), 0.3);
        size('folded', part(coatT, SHED - 0.1, SHED + 0.3) * (1 - part(coatT, SHED + 1.4, SHED + 1.6)));
      } else strip(['folded']);
      strip(['cloth']);

      /* the gloves, a finger at a time, and then the other */
      let limp = 0;
      for (const n of [0, 1]) {
        const k = SIDES[n],
          s = n ? -1 : 1,
          [rise, each] = TUG[n],
          T0 = n ? OFF[0] : 0,
          u = gloveT - T0;
        if (n ? bareR : bareL) {
          strip(GLOVE(k));
          continue;
        }
        if (u <= 0) continue;
        const w = part(u, 0, rise);
        lay(n, tug, w, 0.1);
        const f = Math.min(3.999, Math.max(0, (u - rise) / each)),
          i = ORDER[Math.floor(f)],
          x = f % 1,
          taking = part(u, rise + each * 4 - 0.1, rise + each * 4 + 0.2),
          gone = part(u, rise + each * 4 + 0.1, OFF[n]);
        curl(k, n ? curlR : curlL);
        if (n) curlR = 0;
        else curlL = 0;
        for (const [j, q] of ORDER.entries()) {
          // Loosened ones stay a little long.
          const done = j < Math.floor(f) || taking > 0 ? 1 : j === Math.floor(f) && u > rise ? part(x, 0.5, 0.8) : 0,
            now = j === Math.floor(f) && u > rise && !taking ? part(x, 0.4, 0.62) * (1 - part(x, 0.72, 0.95)) : 0;
          for (const l of ['gf', 'gg']) {
            const o = b[l + k + q];
            o.scale.y = 1 + 0.16 * done + 0.26 * now;
            o.position.y -= 0.24 * gone;
          }
        }
        b['glov' + k].position.y -= 0.24 * gone;
        // The other hand has hold of the end of it.
        const end = taking > 0.5 ? 2 : i;
        spot(b[`gg${k}${end}`], 0, -0.055, 0, at);
        if (taking > 0 && taking < 1) at.lerp(spot(b[`gg${k}2`], 0, -0.055, 0, to), taking);
        reachFor.lerp(at, u < rise ? 1 : toward(dt, 16));
        pull[0].copy(reachFor);
        pull[0].x = -s * pull[0].x + 0.115;
        pull[0].y += 0.045;
        pull[0].z += 0.05;
        pull[1].set(-0.95, -0.35, -0.3);
        const grip = taking > 0 ? 1 : part(x, 0.25, 0.42) * (1 - part(x, 0.8, 1));
        lay(1 - n, pull, w * (1 - part(u, OFF[n] - 0.1, OFF[n])), 0.35 + 0.35 * grip);
        if (u >= OFF[n]) {
          if (n) bareR = true;
          else bareL = true;
        }
      }
      if (gloveT > OFF[0] - 0.2) {
        limp = part(gloveT, OFF[0] - 0.2, OFF[0]) * (1 - part(gloveT, OFF[0] + OFF[1] + 0.9, OFF[0] + OFF[1] + 1.3));
        const past = gloveT > OFF[0] + OFF[1],
          k = past ? 'L' : 'R';
        spot(b['hand' + k], past ? -0.03 : 0.03, -0.14, 0, at);
        stand(b.limp, b.root, at, lean.set(0, 1, 0), front);
        if (past) lay(0, open, limp, 0.8);
      }
      size('limp', limp);

      /* the tape: round his neck, or a yard of it in front of you */
      const paid = part(gaugeK, 0.3, 0.4);
      if (paid > 0) {
        strip(['tapeL', 'tapeR', 'tape']);
        spot(b.handR, 0.012, -0.16, 0, at);
        spot(b.handL, -0.012, -0.16, 0, to);
        b.tapeM.position.copy(at);
        b.tapeM.quaternion.setFromUnitVectors(lean.set(1, 0, 0), to.sub(at).normalize());
        spot(b.handL, -0.012, -0.16, 0, to);
        b.tapeM.scale.set(to.distanceTo(at) / 0.6, paid, 1);
      } else if (tallK > 0.3) {
        // From the hand straight down to the floor, and turned a little, so that one sees it from the side.
        const { y } = node.position;
        strip(['tapeL', 'tapeR', 'tape']);
        spot(b.handL, -0.012, -0.16, 0, at);
        b.root.localToWorld(to.copy(at));
        to.y += (y + 0.02 - to.y) * part(tallK, 0.3, 0.6);
        b.root.worldToLocal(to);
        b.tapeM.position.copy(at);
        b.tapeM.scale.set(Math.max(0.05, to.distanceTo(at)) / 0.6, 1.5, 1);
        b.tapeM.quaternion.setFromUnitVectors(lean.set(1, 0, 0), to.sub(at).normalize());
        turn(b.tapeM, -1);
      } else strip(['tapeM']);

      /* the stool opens the way he would */
      const unfold = part(sitK, 0.04, 0.3);
      if (sitK > 0.001) {
        size('seat', part(sitK, 0, 0.12));
        turn(b.stoolA, 0, 0, -0.5 * (1 - unfold));
        turn(b.stoolB, 0, 0, 0.5 * (1 - unfold));
      } else strip(['seat', 'stoolA', 'stoolB']);

      curl('L', curlL);
      curl('R', curlR);
    },
  };
};
