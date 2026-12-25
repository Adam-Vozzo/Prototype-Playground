import * as T from 'three';
import type { RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Linkman.glb?url';
import type { LampRig } from '../lantern';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, type Gait, type Joint } from './kit';

/** What its brain can ask of it besides acts. */
export interface LinkmanRig extends LampRig {
  /** How well its body can be seen: 0 a few white things in the dark .. 1 plain. */
  seen: number;
}
const STEP: Gait = { stance: 0.78, duty: 0.62, lift: 0.1, swing: [0.26, 0.6] };
const STRIDE: Gait = { stance: 1.25, duty: 0.52, lift: 0.17, swing: [0.18, 0.4] };
const middle = new T.Vector3(0, 0.9, 0);
/** Centimetres, standing: hips, shoulders, and how long the bars are. */
const HIP = 118,
  LONG = 102,
  BAR = { torso: 0.43, arm: 0.3, leg: 0.46 };
const X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  D = new T.Vector3(),
  N = new T.Vector3(),
  tmp = new T.Vector3(),
  hip = new T.Vector3(),
  chestAt = new T.Vector3(),
  m = new T.Matrix4(),
  e = new T.Euler(),
  q = new T.Quaternion();
const cm = (v: V3, x: number, y: number, z: number) => v.set(x * 0.01, y * 0.01, z * 0.01);

/** Turn a joint so that its +Y runs along `y` and its +Z leans towards `z`. */
function stand(j: Joint, y: V3, z: V3) {
  Y.copy(y).normalize();
  X.crossVectors(Y, z);
  if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
  X.normalize();
  j.o.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z.crossVectors(X, Y)));
}
/** Lay a pair of lazy tongs from a to b. `b` is brought nearer when the bars won't reach. */
function tongs(bars: Joint[], a: V3, b: V3, normal: V3, bar: number) {
  const n = bars.length / 2;
  D.copy(b).sub(a);
  let len = D.length();
  if (len < 1e-3) D.set(0, -1, 0), (len = 0.02);
  else D.divideScalar(len);
  if (len > n * bar * 0.995) {
    len = n * bar * 0.995;
    b.copy(a).addScaledVector(D, len);
  }
  const h = len / n,
    c = h / bar,
    s = Math.sqrt(1 - c * c);
  X.crossVectors(normal, D);
  if (X.lengthSq() < 1e-4) X.set(0.3, 0, 1).cross(D);
  X.normalize();
  Z.crossVectors(D, X);
  for (let i = 0; i < bars.length; i++) {
    const { o } = bars[i],
      t = i % 2 ? -s : s;
    Y.copy(D).multiplyScalar(c).addScaledVector(X, t);
    o.quaternion.setFromRotationMatrix(m.makeBasis(N.crossVectors(Y, Z), Y, Z));
    o.position.copy(a).addScaledVector(D, h * ((i >> 1) + 0.5));
  }
}

/**
 * The Linkman: a folding clothes-horse with a footman's livery hung out on it. Your eye does the rest. Every limb is lazy tongs worked from its two
 * ends, so it has no knees and no elbows; it only gets longer. A second light and it folds.
 */
const linkman: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 3.6),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const bars = (k: string, n: number) => Array.from({ length: n * 2 }, (_, i) => j(`${k}${i >> 1}${'ab'[i % 2]}`));
  const hips = j('Hips'),
    chest = j('Chest'),
    neck = j('Neck'),
    head = j('Head'),
    coat = j('Coat'),
    jabot = j('Jabot'),
    hook = j('Hook'),
    lamp = j('Lamp'),
    torso = bars('T', 3);
  const sides = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, k, arm: bars('A' + k, 4), leg: bars('G' + k, 3), sleeve: j('Sleeve' + k), glove: j('Glove' + k), f1: j(`Fing${k}1`), f2: j(`Fing${k}2`), sock: j('Sock' + k), shoe: j('Shoe' + k), tack: j('Tack' + k), hand: new T.Vector3(), from: new T.Vector3() };
  });
  const [L, R] = sides;
  // White things and the glass have a colour of their own, so they can show when the rest does not.
  const white = new T.Color(),
    glass = new T.Color();
  let pane: T.ShaderMaterial | null = null;
  body.root.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh) || (o.name !== 'white' && o.name !== 'lamp')) return;
    const mat = o.material as T.ShaderMaterial;
    mat.uniforms.uTint = { value: o.name === 'white' ? white : glass };
    if (o.name === 'lamp') pane = mat;
    else mat.uniforms.uFade = { value: 1 };
  });
  const dye = body.skin.uniforms.uTint.value.clone();
  let seenNow = 0.3;

  const legs = new Legs(
    body,
    sides.map(({ s, shoe }, i) => ({ hip: hips, knee: neck, foot: shoe, home: new T.Vector3(s * 0.12, 0, 0.02), pole: new T.Vector3(0, 0, 1), group: i, sole: 0.09 })),
    0.7,
  );
  const tails = sides.map(({ k }) => new Chain(body, [j(`Tail${k}1`), j(`Tail${k}2`)], 0.28, { stiff: [60, 40], damp: 4, gravity: 9 }));
  const queue = new Chain(body, [j('Queue1'), j('Queue2')], 0.14, { stiff: [120, 80], damp: 5, gravity: 7 });
  const sway = new Chain(body, [lamp], 0.24, { stiff: 34, damp: 1.6, gravity: 9 });
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      tall: 1,
      lean: 0.1,
      roll: 0,
      twist: 0,
      neck: 0,
      headX: 0,
      headY: 0,
      headZ: 0,
      // Lamp hand, then the other; centimetres from the ground under it.
      lx: 27,
      ly: 130,
      lz: 38,
      rx: -17,
      ry: 128,
      rz: -16,
      // Which way the fingers of the other hand point, and how far the palm is turned up.
      fx: 0,
      fy: -1,
      fz: 0.2,
      palm: 0,
      curl: 0.35,
      hook: 0,
      fold: 0,
      wide: 0,
    },
    {
      y: [9, 0.8],
      tall: [10, 0.65],
      lean: [9, 0.8],
      twist: [7, 0.9],
      neck: [10, 0.7],
      headX: [9, 0.8],
      headZ: [6, 0.7],
      lx: [9, 0.8],
      ly: [9, 0.8],
      lz: [9, 0.8],
      rx: [11, 0.8],
      ry: [11, 0.8],
      rz: [11, 0.8],
      hook: [16, 0.8],
      fold: [13, 0.55],
    },
  );
  const blink = new Blink(rand),
    gaze = new Gaze(rand);
  let breath = rand() * 9,
    act = '',
    stiff = 1;
  const slow = 0.8 + rand() * 0.4;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      speed = Math.hypot(s.vel.x, s.vel.z),
      t = s.actTime,
      a = s.act,
      dead = s.dead || a === 'dead';
    if (a !== act) {
      if (a === 'stagger') pose.kick('lean', -5), pose.kick('fold', 6);
      if (a === 'reap') pose.kick('lean', 6), pose.kick('rz', 900), pose.kick('ry', -1200);
      if (a === 'windup') pose.kick('tall', 2);
      act = a;
    }
    breath += dt * (0.9 + s.mood * 2) * slow;
    const swell = Math.sin(breath);

    body.rest(s.dt);
    pose.clear();
    pose.set({ lean: 0.1 + 0.015 * swell, ly: 130 + 0.8 * swell, headZ: 0.05 * Math.sin(breath * 0.37) });
    if (speed > 0.15) pose.set({ lean: 0.13 + speed * 0.035, y: -3 });
    let haste = 1;
    switch (a) {
      case 'lead':
        // Going on ahead, half turned, with the lamp held back for you. It looks where you put your feet.
        pose.set({ twist: 0.5, lx: 46, ly: 122, lz: -52, lean: 0.12, headZ: 0.16, headX: 0.12, y: -3 });
        break;
      case 'wait':
        // You have stopped. No hurry. The lamp comes round to the front, a little higher.
        pose.set({ lean: 0.2, lx: 20, ly: 150 + 1.5 * swell, lz: 62, headZ: 0.2 + 0.06 * Math.sin(t * 0.9), headX: 0.14 });
        break;
      case 'beckon': {
        // Glove open, from you to the way it would like you to go.
        const k = ramp(t % 2.6, 0.15, 0.7) * (1 - ramp(t % 2.6, 1.9, 2.5)),
          w = ramp(t % 2.6, 0.7, 1.5);
        pose.set({ lean: 0.2 + 0.12 * k, twist: -0.3 * w * k, lx: 34, ly: 138, lz: 44, rx: mix(-17, mix(-14, -86, w), k), ry: mix(128, 142, k), rz: mix(-16, mix(62, 22, w), k), fx: -0.3 - 0.7 * w * k, fy: -0.15, fz: 1 - w * k, palm: k, curl: 0.35 - 0.3 * k, headX: 0.12, headZ: -0.18 * w });
        break;
      }
      case 'bow': {
        const k = pulse(s.actPhase, 0, 0.35, 0.6, 1);
        pose.set({ lean: mix(0.1, 1.02, k), y: -6 * k, lx: mix(27, 66, k), ly: 126, lz: mix(38, 8, k), rx: mix(-17, 4, k), ry: mix(128, 142, k), rz: mix(-16, 44, k), fx: 0.8 * k, fz: 0.3, palm: 0.2, headX: 0.3 * k });
        break;
      }
      case 'host':
        // This is the place. After you.
        pose.set({ lean: 0.3, twist: 0.25, lx: 44, ly: 172, lz: 52, rx: -34, ry: 112, rz: 66, fx: -0.35, fy: -0.35, fz: 1, palm: 0.9, curl: 0.05, headZ: 0.3, headX: 0.25 });
        break;
      case 'windup': {
        // Everything it has, upwards. The lamp goes to the roof and for once there is light on all of it.
        const k = ramp(s.actPhase, 0, 0.42);
        haste = 1.5;
        pose.set({ y: 17 * k, tall: 1 + 0.25 * k, lean: 0.1 - 0.2 * k, neck: 0.25 * k, headX: 0.5 * k, lx: mix(27, 40, k), ly: mix(130, 338, k), lz: mix(38, 14, k), rx: mix(-17, -44, k), ry: mix(128, 345, k), rz: mix(-16, -24, k), fx: 0, fy: -1 + 2 * k, fz: 0.3, curl: 1.2, hook: k, wide: 0.25 });
        break;
      }
      case 'reap':
        haste = 2.4;
        pose.set({ y: -48, z: 14, lean: 1.0, tall: 1.12, neck: -0.2, headX: -0.5, lx: 62, ly: 180, lz: -30, rx: -4, ry: 20, rz: 176, fx: 0, fy: -0.8, fz: 0.7, curl: 1.2, hook: 1, wide: 0.25 });
        break;
      case 'recover':
        // Bent double, feeling about for what it hit. The lamp is where you can reach it.
        pose.set({ y: -44, z: 8, lean: 0.95, neck: -0.1, headX: -0.3, headY: 0.4 * Math.sin(t * 5), lx: 46, ly: 78, lz: 58, rx: -8 + 16 * Math.sin(t * 6), ry: 32, rz: 128, fy: -0.9, fz: 0.4, curl: 1.2, hook: 1 });
        break;
      case 'haul':
        pose.set({ lean: 0.02, lx: 30, ly: 128, lz: 34, rx: -24, ry: 152, rz: 44, fy: -1, curl: 1.2, hook: 1, headX: 0.2, headZ: -0.2 });
        break;
      case 'eat':
        pose.set({ y: -40, lean: 0.8, lx: 44, ly: 96, lz: 30, rx: -8, ry: 70 + 4 * Math.sin(t * 7), rz: 74, fy: -1, curl: 1.2, hook: 1, headX: 0.3 + 0.2 * Math.sin(t * 7), headZ: 0.1 });
        break;
      case 'sneak': {
        // In the dark it can't see either. Both gloves out in front.
        const w = s.time * 3.1;
        pose.set({ lean: 0.36, y: -14, lx: 24 + 8 * Math.sin(w), ly: 132, lz: 74, rx: -24 + 10 * Math.sin(w * 0.8 + 1), ry: 136 + 6 * Math.sin(w), rz: 82, fx: 0, fy: 0, fz: 1, palm: 0.1, curl: 0.2 + 0.2 * Math.sin(w * 1.7), headY: 0.4 * Math.sin(w * 0.6) });
        break;
      }
      case 'stagger':
        pose.set({ fold: 0.5 + 0.12 * Math.sin(t * 21) * Math.exp(-t * 3), roll: 0.2 * Math.sin(t * 7), headZ: 0.5 * Math.sin(t * 8), lean: 0.3, rx: -50, ry: 90, rz: 20, curl: 0.1 });
        break;
      case 'undone':
        // What it is: washing.
        pose.set({ fold: 1, curl: 0.1, headZ: 0.3 });
        haste = 1.3;
        break;
      case 'rise': {
        const k = ramp(s.actPhase, 0.05, 0.9);
        pose.set({ fold: (1 - k) * (1 + 0.07 * Math.sin(t * 13)), roll: 0.1 * Math.sin(t * 9) * (1 - k), headZ: 0.3 * (1 - k) });
        break;
      }
      case 'sleep':
        // Shut up tight and stood against the wall, thin as a prop.
        pose.set({ y: 16, tall: 1.24, lean: 0, neck: 0.5, headX: 0.7, lx: 10, ly: 192, lz: 16, rx: -10, ry: 190, rz: 14, fy: 1, curl: 0.2 });
        break;
      case 'dead':
        pose.set({ fold: 1.04, curl: 0, headZ: 1.1, roll: 0.05 });
        break;
    }
    // Falling down is quicker than getting up.
    pose.step(dt, haste);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);
    const fold = clamp(g('fold'), 0, 1.06),
      up = 1 - fold,
      flat = clamp(fold);
    stiff += ((flat > 0.6 ? 0.25 : 1) - stiff) * (1 - Math.exp(-dt * 6));

    legs.walk(s, speed > 2.4 ? STRIDE : STEP, middle);
    const [lf, rf] = legs.legs;
    const step = speed > 0.12 ? (lf.swinging ? Math.sin(lf.u * Math.PI) : 0) - (rf.swinging ? Math.sin(rf.u * Math.PI) : 0) : 0;
    const ground = legs.ground.y;

    /* ---- the frame ---- */
    // Hips over the feet, a little to the side of the one that stands.
    const hy = Math.max(20, mix(HIP + g('y') + Math.abs(step) * 2.5, 20, flat)) + ground * 100;
    cm(hip, -step * 3.2 * up, hy, g('z') * up);
    hips.o.position.copy(hip);
    const lean = g('lean') * up,
      roll = g('roll') + step * 0.045 * up;
    e.set(lean, 0, roll, 'YXZ');
    const long = mix(LONG * g('tall'), 13, flat);
    chestAt.set(0, long * 0.01, 0).applyEuler(e).add(hip);
    tongs(torso, hip, chestAt, tmp.set(0, 0, 1), BAR.torso);
    chest.o.position.copy(chestAt);
    const look = dead || flat > 0.4 || a === 'sleep' || a === 'windup' || a === 'reap' ? null : s.look;
    gaze.step(body.node, tmp.set(0, 2.2 * body.scale, 0), look, dt, 2.2, 0.7, up > 0.5 && a === 'idle' ? 0.6 : 0, 5);
    const turned = gaze.yaw.x;
    chest.o.quaternion.setFromEuler(e.set(lean * 0.72 + 0.25 * flat, g('twist') + turned * 0.22 * up, roll * 0.5, 'YXZ'));
    coat.o.scale.set(1 + 0.35 * flat, 1 - 0.76 * flat, 1 + 0.7 * flat);
    jabot.turn(-lean * 0.8);
    // The hook of the hanger keeps upright when the rest leans, up to a point; folded, it nods right over.
    neck.turn(g('neck') - lean * 0.5 + 1.25 * flat, turned * 0.3 * up, 0.12 * flat);
    head.turn(g('headX') + gaze.pitch.x * 0.8 * up - lean * 0.2 - 0.2 * flat, g('headY') + clamp(turned * 0.75, -1.4, 1.4) * up, g('headZ') + 0.35 * flat);
    const shut = Math.max(blink.step(dt, s.mood), a === 'sleep' || dead ? 1 : 0),
      wide = 1 + g('wide');
    for (const o of sides) o.tack.o.scale.set(wide, Math.max(0.05, wide * (1 - shut)), 1);

    /* ---- legs ---- */
    for (const [i, o] of sides.entries()) {
      const l = legs.legs[i];
      const foot = body.root.worldToLocal(tmp.copy(l.at));
      const at = o.from.copy(foot);
      at.y += 0.09;
      at.x += o.s * 0.07 * flat;
      const top = o.hand.copy(hip);
      top.x += o.s * 0.1;
      const shoe = o.shoe.o;
      // Bars can't stretch for ever: the shoe comes along.
      D.copy(at).sub(top);
      const far = D.length(),
        most = BAR.leg * 3 * 0.995;
      if (far > most) at.copy(top).addScaledVector(D, most / far);
      if (a === 'sleep' || g('y') > 8) at.y = Math.min(at.y, foot.y + 0.09);
      shoe.position.copy(at);
      shoe.quaternion.setFromEuler(e.set(l.tip * 0.8 * up, o.s * (0.16 + 0.7 * flat), o.s * -0.4 * flat, 'YXZ'));
      const shin = Y.copy(top).sub(at).clone().normalize();
      tongs(o.leg, at, top, tmp.set(0, 0.12, 1), BAR.leg);
      o.sock.o.position.copy(at);
      shin.lerp(D.set(o.s * 0.95, -0.02, 0.45 - 0.7 * i), flat);
      stand(o.sock, shin, tmp.set(0, 0, 1));
      if (flat > 0.02) o.sock.o.scale.set(1, 1, 1 - 0.55 * flat);
    }

    /* ---- arms ---- */
    chest.o.updateMatrix();
    for (const o of sides) {
      const right = o.s < 0;
      const from = cm(o.from, o.s * 20.5, -5, 0).applyMatrix4(chest.o.matrix);
      cm(o.hand, right ? g('rx') : g('lx'), (right ? g('ry') : g('ly')) + ground * 100, right ? g('rz') : g('lz'));
      if (speed > 0.15 && a !== 'reap' && a !== 'windup') o.hand.y += 0.012 * Math.sin(s.time * 5 + o.s);
      if (flat > 0.01) o.hand.lerp(cm(tmp, o.s * 58, (right ? 4 : 47) + ground * 100, right ? 34 : 26), flat);
      tongs(o.arm, from, o.hand, tmp.set(0.8, 0.1, -0.6 * o.s), BAR.arm);
      o.sleeve.o.position.copy(from);
      const along = D.copy(from).sub(o.hand).normalize().clone();
      along.lerp(tmp.set(-o.s * 0.9, 0.3, -0.2), flat * 0.8);
      stand(o.sleeve, along, tmp.set(0, 0, 1));
      const fingers = right ? N.set(g('fx'), g('fy'), g('fz')) : N.set(0.1, -0.95, 0.35);
      if (right && flat > 0.01) fingers.lerp(tmp.set(-0.7, -0.05, 0.7), flat);
      fingers.normalize();
      const f = fingers.clone(),
        turn = (right ? g('palm') : 0) * Math.PI;
      // Back of the hand: up and out, rolled over by `palm`.
      const back = tmp.set(-Math.sin(turn) * 0.9 * o.s, Math.cos(turn), 0.4 * Math.cos(turn)).addScaledVector(f, 0.001);
      o.glove.o.position.copy(o.hand);
      stand(o.glove, D.copy(f).negate(), back.clone());
      const curl = right ? g('curl') * (1 - flat) : 1.15 * (1 - flat * 0.7);
      o.f1.turn(curl);
      o.f2.turn(curl * 1.15);
      if (!right) {
        lamp.o.position.copy(o.hand).addScaledVector(f, 0.13);
        if (flat > 0.01) lamp.o.position.lerp(cm(X, 60, 35.2 + ground * 100, 38), flat);
      }
    }
    // Up the sleeve until it is wanted.
    const out = g('hook');
    hook.o.scale.setScalar(Math.max(0.001, clamp(out * 1.3)));
    hook.move(0, 0.12 * (1 - clamp(out)));
    body.tell(a === 'windup' ? ramp(s.actPhase, 0.1, 0.4) : a === 'reap' ? 1 : 0, dt);

    /* ---- what is left to itself ---- */
    body.root.updateWorldMatrix(false, true);
    for (const c of tails) c.step(dt, undefined, stiff);
    queue.step(dt);
    if (flat < 0.5) sway.step(dt);
    else sway.reset();
    if (dead) lamp.o.quaternion.slerp(q.setFromEuler(e.set(0.4, 0, -1.4)), clamp(t * 2)), (lamp.o.position.y -= 0.24 * clamp(t * 2));

    /* ---- how much of it there is to see ---- */
    seenNow += (Math.max(clamp(rig.seen), flat, dead ? 1 : 0) - seenNow) * (1 - Math.exp(-dt * 5));
    body.skin.uniforms.uTint.value.copy(dye).multiplyScalar(mix(0.2, 1, seenNow));
    body.skin.uniforms.uRim.value = 0.3 * seenNow;
    // Glimpsed: with nothing but the dark on it there is less of it than there ought to be.
    body.skin.uniforms.uFade.value = seenNow > 0.6 ? 1 : seenNow > 0.24 ? 0.75 : 0.5;
    white.setScalar(mix(0.62, 0.98, seenNow));
  };

  const hang = body.point('Tip', 0, 0, 0, 'mouth');
  const rig: LinkmanRig = {
    node: body.node,
    skin: body.skin,
    mouth: hang,
    eye: body.point('Head', 0, -3, 4, 'eye'),
    lamp: body.point('Lamp', 0, -23, 0, 'lamp'),
    size: { radius: 0.32 * body.scale, height: 2.5 * body.scale, length: 0.6 * body.scale },
    update,
    flame(on, red) {
      glass.setRGB(mix(0.16, 1.12, on), mix(0.15, mix(1.05, 0.34, red), on), mix(0.18, mix(1, 0.2, red), on));
      if (pane) pane.uniforms.uGlow.value = clamp(on * 1.6);
    },
    seen: 0.3,
    flash: (v) => body.struck(v, 0.05),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: [L, R].map(({ k }) => body.point('Shoe' + k, 0, -9, 0)),
    get onStep() {
      return legs.onStep;
    },
    set onStep(f) {
      legs.onStep = f;
    },
  };
  rig.flame(1, 0);
  return rig;
};
export default linkman;
