import * as T from 'three';
import { pawContact, pupStep, type TrailGround } from './gait.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pupPelt } from './pup-pelt.ts';
import { Batch, type Point } from './mesh.ts';
import { projectGrain, weathering } from './hero.ts';
import type { Surface } from './field-feet.ts';

const { sin, cos, PI } = Math;
const snow = 0xfff5e7,
  pearl = 0xe7ebef,
  silver = 0xb7c4cb,
  slate = 0x778599;
const ink = 0x241f28,
  inner = 0xc78378,
  red = 0xf33727,
  fold = 0x9e1f29,
  trim = 0xffbe69;

// Cross-sections down the muzzle, spine or tail. The dorsal stripe and
// pale belly stay readable even when the animal is only twenty pixels high.
function coat(g: Batch, rings: [number, number, number, number, number][]) {
  let prev: Point[] = [];
  for (const [z, y, w, h, colour] of rings) {
    const ring = Array.from({ length: 10 }, (_, i): Point => [
      w * sin((PI * i) / 5),
      y + h * cos((PI * i) / 5),
      z,
    ]);
    if (!prev.length) g.cap(ring, colour, false);
    else
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10,
          side = Math.min(i, 9 - i);
        g.smoothQuad(prev[i], prev[j], ring[j], ring[i], side >= 3 ? snow : colour);
      }
    prev = ring;
  }
  g.cap(prev, rings.at(-1)![4], true, 0.82);
}

function face(g: Batch) {
  coat(g, [
    [-0.253, -0.031, 0.066, 0.045, snow],
    [-0.202, -0.021, 0.084, 0.065, snow],
    [-0.16, -0.018, 0.108, 0.084, snow],
    [-0.111, 0.006, 0.179, 0.144, pearl],
    [-0.024, 0.013, 0.212, 0.183, silver],
    [0.071, 0.005, 0.199, 0.165, silver],
    [0.145, -0.022, 0.105, 0.093, slate],
  ]);
  g.beam([0, -0.011, -0.27], [0, -0.006, -0.236], 0.038, 0.043, ink, 6);
  g.beam([0, -0.05, -0.227], [0, -0.062, -0.132], 0.035, 0.057, ink, 6);
  g.beam([0, -0.064, -0.208], [0, -0.106, -0.229], 0.031, 0.022, 0xf7887b, 6);
  g.tri([-0.042, 0.086, -0.151], [0.042, 0.086, -0.151], [0, 0.185, -0.032], snow);
  for (const side of [-1, 1]) {
    const p = (x: number, y: number, z: number): Point => [side * x, y, z];
    // A pair of layered cheek tufts.
    g.beam(p(0.104, -0.036, -0.087), p(0.229, -0.059, 0.046), 0.078, 0.006, snow, 7);
    g.beam(p(0.138, -0.033, -0.042), p(0.216, -0.121, 0.054), 0.064, 0.005, pearl, 7);
    g.beam(p(0.086, 0.082, -0.138), p(0.145, 0.086, -0.116), 0.015, 0.009, snow, 5);
  }
}

function ear(g: Batch, side: number) {
  const p = (x: number, y: number, z: number): Point => [side * x, y, z];
  const a = p(-0.092, 0, -0.045),
    b = p(0.086, -0.03, -0.019),
    c = p(0.059, 0.218, 0.019),
    d = p(0, 0.004, 0.119);
  const e = p(-0.059, 0.041, -0.044),
    f = p(0.081, 0.016, -0.018),
    h = p(0.075, 0.094, 0.061);
  g.quad(a, e, f, b, silver);
  g.tri(e, f, c, slate);
  g.smoothQuad(a, d, h, c, pearl);
  g.tri(b, c, h, silver);
  g.tri(d, b, h, silver);
  g.tri(p(-0.044, 0.041, -0.051), p(0.064, 0.029, -0.036), p(0.054, 0.178, -0.001), inner);
  g.tri(p(-0.048, 0.021, -0.06), p(0.035, 0.009, -0.04), p(-0.018, 0.077, -0.055), snow);
}

export function makePup() {
  const root = new T.Group(),
    bones: T.Bone[] = [],
    parts: T.BufferGeometry[] = [];
  const indices: number[] = [],
    weights: number[] = [];
  // The scarf, face and tail are rigid. The pelt shares the same draw call.
  function joint(parent: T.Bone | null, at: Point, draw?: (g: Batch) => void) {
    const bone = new T.Bone();
    bone.position.set(...at);
    parent?.add(bone);
    if (!draw) {
      bones.push(bone);
      return bone;
    }
    const g = new Batch(true);
    draw(g);
    const mesh = g.finish();
    mesh.material.dispose();
    const origin = bone.getWorldPosition(new T.Vector3());
    const part = mesh.geometry.translate(origin.x, origin.y, origin.z);
    for (let i = 0; i < part.attributes.position.count; i++) {
      indices.push(bones.length, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    parts.push(part);
    bones.push(bone);
    return bone;
  }

  const back = joint(null, [0, 0.399, 0], (g) => {
    g.beam([0, 0.013, -0.189], [0, 0.151, -0.344], 0.151, 0.129, pearl, 8);
    // The layered wrap runs at right angles to the neck.
    g.beam([0, 0.041, -0.231], [0, 0.126, -0.318], 0.2, 0.191, fold, 10);
    g.beam([0, 0.06, -0.241], [0, 0.119, -0.303], 0.213, 0.209, red, 10);
    g.beam([0, 0.101, -0.279], [0, 0.109, -0.287], 0.214, 0.213, trim, 10);
    g.beam([0.163, 0.129, -0.205], [0.236, 0.14, -0.205], 0.074, 0.062, fold, 6);
    g.beam([0, -0.058, -0.371], [0, -0.151, -0.328], 0.091, 0.005, red, 6);
  });
  const head = joint(back, [0, 0.174, -0.384], face);
  const eyes = joint(head, [0, 0.033, 0], (g) => {
    for (const side of [-1, 1]) {
      g.beam([side * 0.092, 0, -0.1], [side * 0.114, 0, -0.148], 0.037, 0.034, ink, 10);
      g.beam([side * 0.114, 0, -0.148], [side * 0.118, 0, -0.157], 0.034, 0.023, ink, 10);
      g.box(side * 0.115, 0.012, -0.157, 0.016, 0.016, 0.011, snow, -side * 0.43);
    }
  });
  const ears = [-1, 1].map((side) => joint(head, [side * 0.11, 0.094, 0], (g) => ear(g, side)));
  const ribbon = joint(back, [0.198, 0.134, -0.204], (g) => {
    // A folded kerchief with a notched hem and a woven stripe.
    const strip = (t: number, width: number, lift: number): Point[] => [
      [0.041 + 0.112 * t, lift - width, t],
      [0.065 + 0.112 * t, lift, t],
      [0.035 + 0.112 * t, lift + width, t],
    ];
    let prev: Point[] = [
      [0.011, -0.041, 0],
      [0.028, 0, 0],
      [0.01, 0.041, 0],
    ];
    for (const [t, width, y, colour] of [
      [0.11, 0.067, 0.006, red],
      [0.218, 0.064, -0.01, red],
      [0.235, 0.063, -0.015, trim],
      [0.299, 0.058, -0.029, red],
    ]) {
      const ring = strip(t, width, y);
      if (t > 0.25) ring[1][2] -= 0.028;
      for (let i = 0; i < 2; i++)
        g.smoothQuad(prev[i], prev[i + 1], ring[i + 1], ring[i], colour, i ? 1 : 0.84);
      prev = ring;
    }
    g.beam([0, -0.024, 0], [0.043, -0.091, 0.143], 0.047, 0.019, fold, 6);
  });
  const tail = joint(back, [0, 0.043, 0.268], (g) => {
    coat(g, [
      [0, 0, 0.071, 0.067, slate],
      [0.135, 0.023, 0.076, 0.094, slate],
      [0.242, 0.067, 0.083, 0.092, silver],
      [0.324, 0.138, 0.063, 0.071, snow],
      [0.368, 0.216, 0.008, 0.007, snow],
    ]);
  });
  const legs: {
    thigh: T.Bone;
    knee: T.Bone;
    shin: T.Bone;
    hock: T.Bone;
    ankle: T.Bone;
    heel: number;
    paw: T.Bone;
    top: number;
    low: number;
    front: boolean;
    side: number;
    planted: T.Vector3;
    correction: T.Vector3;
    lastFoot: T.Vector3;
    liftOff: number;
    step: number;
  }[] = [];
  for (const front of [true, false])
    for (const side of [-1, 1]) {
      const top = front ? 0.159 : 0.168,
        low = front ? 0.162 : 0.158,
        heel = front ? 0.082 : 0.102;
      const thigh = joint(back, [side * (front ? 0.09 : 0.125), -0.019, front ? -0.217 : 0.24]);
      const knee = joint(thigh, [0, -top, 0]);
      const shin = joint(thigh, [0, -top, 0]);
      const hock = joint(shin, [0, -low, 0]);
      const ankle = joint(shin, [0, -low, 0]);
      const paw = joint(ankle, [0, -heel, 0]);
      paw.name = `${front ? 'Front' : 'Back'} ${side > 0 ? 'right' : 'left'} paw`;
      legs.push({
        thigh,
        knee,
        shin,
        hock,
        ankle,
        heel,
        paw,
        top,
        low,
        front,
        side,
        planted: new T.Vector3(),
        correction: new T.Vector3(),
        lastFoot: new T.Vector3(),
        liftOff: 0,
        step: -1,
      });
    }
  parts.push(
    pupPelt(
      bones.indexOf(back),
      back.position.y,
      legs.map((leg) => ({
        front: leg.front,
        side: leg.side,
        top: leg.top,
        low: leg.low,
        heel: leg.heel,
        hock: bones.indexOf(leg.hock),
        ankle: bones.indexOf(leg.ankle),
        hip: leg.thigh.getWorldPosition(new T.Vector3()).toArray(),
        thigh: bones.indexOf(leg.thigh),
        knee: bones.indexOf(leg.knee),
        shin: bones.indexOf(leg.shin),
        paw: bones.indexOf(leg.paw),
      })),
      indices,
      weights,
    ),
  );
  const geo = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  projectGrain(geo);
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  const material = new T.MeshLambertMaterial({ vertexColors: true, map: weathering(), side: T.DoubleSide });
  const skin = new T.SkinnedMesh(geo, material);
  skin.castShadow = true;
  skin.add(back);
  skin.bind(new T.Skeleton(bones));
  skin.boundingSphere = new T.Sphere(new T.Vector3(0, 0.42, 0), 1.02);
  geo.addEventListener('dispose', () => skin.skeleton.dispose());
  root.add(skin);

  let lastPose = 0,
    last = 0,
    sit = 0;
  const foot = new T.Vector3(),
    unturn = new T.Quaternion(),
    hip = new T.Vector3(),
    unbend = new T.Quaternion();
  function pose(
    t: number,
    stride: number,
    resting: boolean,
    ground?: TrailGround,
    d = 0,
    gait?: number,
    surface?: Surface,
    motion?: {
      stepLength: number;
      trot: number;
      forward: number;
      lateral: number;
      pivot: number;
      look: number;
    },
  ) {
    const dt = T.MathUtils.clamp(t - last, 0, 0.1);
    last = t;
    // Reduced motion can freeze the visual clock while the ranger pets him.
    if (dt || gait === undefined) sit = dt ? T.MathUtils.damp(sit, resting ? 1 : 0, 10, dt) : Number(resting);
    const run = (gait ?? (stride && !resting ? 1 : 0)) * (1 - sit);
    const stepLength = motion?.stepLength ?? 0.43;
    const trot = motion?.trot ?? 1;
    const chase = T.MathUtils.smoothstep(stepLength, 0.52, 0.8);
    const stance = Math.min(1.17 - 0.38 * trot, 0.293 / stepLength);
    const breath = 0.004 * sin(3.4 * t) * (1 - run);
    // Weight settles halfway through support, then rises as the paws
    // leave the ground. Keep the head steadier than the ribcage.
    const beat = 2 * stride - PI * stance;
    const settle = run * (0.004 + 0.007 * trot + 0.004 * chase) * cos(beat);
    const sway = run * sin(stride - 0.5 * PI * stance);
    const pitch =
      0.43 * sit + run * (0.014 * (1 - trot) * sin(2 * stride - 0.7) + 0.008 * trot * sin(beat - 0.4));
    back.rotation.set(pitch, 0, sway * (0.036 - 0.021 * trot));
    back.position.set(sway * (0.014 - 0.008 * trot), 0.428 + breath - 0.153 * sit - 0.026 * run - settle, 0);
    unbend.copy(back.quaternion).invert();
    const curious = (1 - run) * T.MathUtils.smoothstep(sin(t * 1.04), 0.45, 0.92);
    const sniff = (1 - run) * T.MathUtils.smoothstep(cos(t * 1.04), 0.72, 1);
    head.position.y = 0.174 - 0.048 * sniff + 0.54 * settle - 0.009 * run;
    head.position.z = -0.384 - 0.044 * sniff;
    head.rotation.set(
      0.055 + breath * 4 + 0.162 * curious - 0.63 * pitch - (0.46 + 0.068 * sin(14 * t)) * sniff,
      (motion?.look ?? 0) + 0.24 * curious * cos(t) + 0.14 * sniff * sin(3 * t) - 0.027 * sway,
      0.227 * curious * sin(t * 1.2) - 0.021 * sway,
    );
    eyes.scale.y = 0.13 + 0.87 * T.MathUtils.smoothstep(Math.abs((t % 4.29) - 2.24), 0, 0.093);
    for (let i = 0; i < 2; i++) {
      const prick = T.MathUtils.smoothstep(sin(2.6 * t + 0.15 * i), 0.81, 1);
      ears[i].rotation.set(
        -0.14 * run + 0.11 * prick + 0.046 * run * sin(beat - 0.9),
        (i ? 1 : -1) * (0.16 * curious + 0.24 * prick),
        (i ? 1 : -1) * (0.18 * prick - 0.05 * run),
      );
    }
    const wag = (0.24 + 0.42 * curious - 0.1 * run) * sin(6.1 * t - 0.53) + 0.19 * run * sin(stride - 0.6);
    tail.rotation.set(-0.136 + 0.15 * sit + 0.066 * cos(6 * t) + 0.046 * run * sin(beat - 0.87), wag, 0);
    ribbon.rotation.set(
      0.42 - 0.54 * run + 0.092 * sin(7 * t),
      0.12 + 0.088 * sin(5.4 * t),
      0.15 * sin(t * 4.3),
    );
    if (surface) unturn.copy(root.quaternion).invert();
    // A hind foot precedes the forefoot on the same side at a walk.
    // The delay widens into alternating diagonal pairs at a trot. Keep
    // front contacts on multiples of PI for the tracks in snow and mud.
    for (const leg of legs) {
      const { thigh, shin, paw, front, side, top, low, heel } = leg;
      const lead = front ? 0 : 0.45 + 0.55 * trot;
      const phase = stride / PI + (side > 0 ? 1 : 0) + lead;
      const cycle = phase % 2;
      const swingTime = Math.max(0, (cycle - stance) / (2 - stance));
      const wave = sin(PI * swingTime);
      const lift = run * wave * wave;
      const rise = (front ? 0.045 + 0.027 * trot : 0.038 + 0.022 * trot) + 0.013 * chase;
      let liftY = rise * lift * (1 + (front ? 0.14 : -0.12) * cos(PI * swingTime));
      // Hermite return arc with a brief roll off the toes. Limit the
      // backswing so fore and hind feet never kick one another at speed.
      const travel =
        cycle < stance
          ? (cycle - 0.5 * stance) * stepLength
          : stance * stepLength * (0.5 - T.MathUtils.smoothstep(swingTime, 0, 1)) +
            (0.28 + (stepLength * (2 - stance) - 0.28) * Math.exp(-26 * swingTime * (1 - swingTime))) *
              swingTime *
              (1 - swingTime) *
              (1 - 2 * swingTime);
      const strideScale = T.MathUtils.smoothstep(run, 0, 0.65);
      const forward = (motion?.forward ?? 1) + (motion?.pivot ?? 0) * thigh.position.x;
      const sideways = (motion?.lateral ?? 0) + (motion?.pivot ?? 0) * thigh.position.z;
      const reach = travel * strideScale;
      const acrossStep = T.MathUtils.clamp(-sideways * reach, -0.059, 0.059);
      hip.copy(thigh.position).applyQuaternion(back.quaternion).add(back.position);
      const { y, z } = hip;
      let dy = y - 0.044 - liftY;
      let dz =
        thigh.position.z -
        z -
        (front ? 0.054 : 0.15) * sit +
        (front ? -0.008 : 0.026) * run +
        T.MathUtils.clamp(forward * reach, -0.164, 0.164);
      let slope = 0,
        sideBend = 0;
      if (surface) {
        // A pivot sweeps the front and rear paws in opposite directions.
        const step = Math.floor(phase / 2);
        const planted = cycle < stance && run > 0.55;
        foot
          .set(thigh.position.x + acrossStep, 0.044 + liftY, z + dz)
          .applyQuaternion(root.quaternion)
          .add(root.position);
        if (planted) {
          if (leg.step !== step) {
            leg.step = step;
            leg.planted.copy(foot);
            leg.correction.set(0, 0, 0);
          }
          // Let the anchor move only when a sudden turn would pull it
          // beyond reach. Carry any correction through toe-off and blend
          // out in the air, rather than sliding just before push-off.
          leg.correction.subVectors(leg.planted, foot).clampLength(0, 0.031);
          foot.add(leg.correction);
          leg.planted.copy(foot);
        } else if (leg.step === step) {
          const release = Math.max(
            T.MathUtils.smoothstep(swingTime, 0, 0.46),
            1 - T.MathUtils.smoothstep(run, 0.12, 0.55),
          );
          foot.addScaledVector(leg.correction, 1 - release);
        }
        // When a tight reversal would drag a foot along the ground,
        // take a small recovery step. Keep the motion continuous at the
        // transition from a seated pose, including at lower frame rates.
        const replant =
          motion &&
          (run < 0.92 ||
            Math.abs(motion.pivot) > 0.12 ||
            Math.abs(motion.lateral) > 0.08 ||
            motion.forward < 0.925 ||
            leg.correction.lengthSq() > 0.00004);
        if (replant && dt > 0 && lastPose && t - lastPose < 0.12) {
          const deltaX = foot.x - leg.lastFoot.x,
            deltaZ = foot.z - leg.lastFoot.z;
          const distance = Math.hypot(deltaX, deltaZ);
          const limit = dt * (0.84 + 5 * lift);
          const adjust = T.MathUtils.smoothstep(distance, dt * 0.56, dt * 2.3);
          const shuffle = adjust * 0.033 * (1 - T.MathUtils.smoothstep(liftY, 0.011, 0.032));
          leg.liftOff = Math.max(leg.liftOff - dt * 0.47, shuffle);
          if (distance > limit && distance < 0.25) {
            const cut = Math.min(0.055, distance - limit) / distance;
            foot.x -= deltaX * cut;
            foot.z -= deltaZ * cut;
          }
        } else if (dt > 0) leg.liftOff = Math.max(0, leg.liftOff - dt * 0.47);
        if (!dt && lastPose && motion) foot.copy(leg.lastFoot);
        leg.lastFoot.copy(foot);
        liftY = Math.max(liftY, leg.liftOff);
        foot.y = surface(foot.x, foot.z) + 0.044 + liftY;
        foot.sub(root.position).applyQuaternion(unturn);
        const across = foot.x - hip.x;
        sideBend = Math.atan2(across, y - foot.y);
        dy = Math.hypot(across, y - foot.y);
        dz = foot.z - z;
      } else if (ground && run) {
        const n = d / pupStep,
          parity = side === (front ? 1 : -1) ? 1 : 0;
        const step = Math.floor((n - parity) * 0.5) * 2 + parity;
        const from = pawContact(ground, step, front),
          to = pawContact(ground, step + 2, front);
        const blend = T.MathUtils.smoothstep(n - step, 0.93, 2);
        const wx = from.x + (to.x - from.x) * blend,
          wz = from.z + (to.z - from.z) * blend;
        const yaw = root.rotation.y;
        dz = (wx - root.position.x) * sin(yaw) + (wz - root.position.z) * cos(yaw) - z;
        dy -= ground.height(wx, wz) - root.position.y;
        slope = Math.atan2(ground.height(wx, wz - 0.08) - ground.height(wx, wz + 0.08), 0.16);
      }
      // The fore wrist folds back in recovery. On the rear leg the raised
      // hock stays behind the knee, straightening as the toes push off.
      const heelAngle = T.MathUtils.lerp(
        Math.atan2(-dz, dy) + (front ? -0.09 : 0.53) + (front ? -0.51 : 0.14) * lift,
        front ? 0.12 : 1.49,
        sit,
      );
      dy -= heel * cos(heelAngle);
      dz += heel * sin(heelAngle);
      const bend =
        (front ? 1 : -1) *
        Math.acos(T.MathUtils.clamp((dy * dy + dz * dz - top * top - low * low) / (2 * top * low), -1, 1));
      const swing = Math.atan2(-dz, dy) - Math.atan2(low * sin(bend), top + low * cos(bend));
      thigh.rotation.set(swing, 0, sideBend, 'ZXY');
      thigh.quaternion.premultiply(unbend);
      leg.knee.rotation.x = bend * 0.5;
      shin.rotation.x = bend;
      leg.ankle.rotation.x = heelAngle - swing - bend;
      leg.hock.rotation.x = leg.ankle.rotation.x * 0.5;
      const toe = lift * (0.1 - 0.78 * cos(PI * swingTime));
      paw.rotation.set(-heelAngle + toe + slope, 0, -sideBend);
    }
    lastPose = t;
  }
  pose(0, 0, false);
  return { root, pose };
}

// A cylindrical sky band keeps the folds in the north as the camera turns.
// Project both curtains onto the same surface and let the ridges hide them.
export function makeAurora() {
  const root = new T.Group();
  const uniforms = { clock: { value: 0 }, strength: { value: 0 } };
  const geo = new T.CylinderGeometry(69, 69, 48, 64, 1, true, PI - 1.84, 3.68);
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 sheet;
      void main(){
        sheet = vec2((uv.x-.5)*3.68,uv.y*48.+6.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 sheet;
      uniform float clock, strength;
      float hash(vec2 p) {return fract(52.982 * fract(dot(p,vec2(.06711,.00584))));}
      vec3 lights(float x,float y,float t){
        float fold=sin(x*7.+.8*sin(x*13.+t*.16)+t*.21);
        float w=x+.077*fold+.023*sin(x*19.-t*.12);
        float bottom=16.6+2.6*sin(x*5.+t*.09)+1.6*fold+1.1*sin(19.*w+t*.14);
        float h=y-bottom;
        float ray=.71+.16*sin(97.*w+t*.29)+.12*sin(203.*w-.2*t+sin(57.*w+t*.24));
        float spread=smoothstep(-1.7,1.1,h)*exp(-abs(h)*.123);
        float edge=exp(-abs(h)*.98);
        vec3 spectrum=mix(vec3(.024,.47,.26),vec3(.255,.093,.51),smoothstep(0.,13.,h));
        return spectrum*(spread*ray+.27*edge);
      }
      void main(){
        float x=sheet.x,y=sheet.y;
        vec2 cells=vec2(x*13.,y*.197);
        float id=hash(floor(cells));
        vec2 offset=vec2(hash(floor(cells)*1.57),hash(floor(cells)*.62));
        float star=smoothstep(.74,.99,id) * (1.-smoothstep(.008,.061,length(fract(cells)-.16-.68*offset)));
        vec3 colour=lights(x,y,clock)+vec3(.47,.3,.66)*lights(x*-.86+2.1,y-4.6,clock*.72).brg;
        colour+=vec3(.84,.94,1.)*star*(.72+.21*sin(clock*1.43+id*78.));
        gl_FragColor=vec4(colour,strength*(1.-smoothstep(1.47,1.84,abs(x)))*smoothstep(6.,13.,y)*(1.-smoothstep(44.,54.,y)));
        #include <colorspace_fragment>
      }
    `,
  });
  const curtains = new T.Mesh(geo, material);
  curtains.position.y = 30;
  root.add(curtains);
  function pose(time: number, intensity: number) {
    curtains.visible = intensity > 0.001;
    uniforms.clock.value = time;
    uniforms.strength.value = T.MathUtils.clamp(intensity, 0, 1);
  }
  return { root, pose };
}
