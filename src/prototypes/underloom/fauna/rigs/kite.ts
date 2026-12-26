import * as T from 'three';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Kite.glb?url';
import { Body, Blink, Chain, clamp, Gaze, mix, Pose, smooth } from './kit';

/** What the brain tells it, and what it says back. */
export interface Flyer extends Rig {
  /** Where the stick on the end of its string is, and which way it lies. The brain swings it. */
  winder: V3 | null;
  turned: number;
  /** 0 slack .. 1 somebody is on the other end. */
  taut: number;
  /** Somebody is standing on it: it keeps its back level. */
  level: number;
  /** Length of its string, metres. */
  line: number;
}
const RINGS = 14,
  FLAGS = 4;

/** The Kite: cloth on sticks. Every ripple starts at the spine and gets to the tips late. */
const kite: RigMaker = async (seed, size) => {
  const body = await Body.make(url, seed, 9, size),
    { rand, scale } = body;
  const torso = body.joint('Body'),
    neck = body.joint('Neck'),
    stick = body.joint('Winder'),
    wings = ([1, -1] as const).map((s) => ({ s, j: [1, 2, 3].map((n) => body.joint(`Wing${s > 0 ? 'L' : 'R'}${n}`)), lobe: body.joint(`Lobe${s > 0 ? 'L' : 'R'}`) })),
    tail = new Chain(body, Array.from({ length: 7 }, (_, i) => body.joint(`Tail${i + 1}`)), 0.56, { stiff: [26, 16, 9, 6, 4, 3, 2], damp: 1.6, gravity: 5 });
  // Thin enough that the light comes through, or from below it would be a black shape on a bright sky.
  body.root.traverse((o) => {
    if (o instanceof T.SkinnedMesh) (o.material as T.ShaderMaterial).uniforms.uGlow.value = 0.34;
  });

  // Its string, with a rag tied on here and there.
  const geo = new T.BufferGeometry(),
    count = RINGS * 3 + FLAGS * 3,
    at = new Float32Array(count * 3),
    tint = new Float32Array(count * 3),
    index: number[] = [];
  const cream = [0.88, 0.8, 0.62],
    rags = [
      [0.74, 0.53, 0.25],
      [0.9, 0.84, 0.7],
      [0.27, 0.33, 0.47],
      [0.9, 0.84, 0.7],
    ];
  for (let i = 0; i < RINGS * 3; i++) tint.set(cream, i * 3);
  for (let i = 0; i < RINGS - 1; i++) for (let k = 0; k < 3; k++) index.push(i * 3 + k, i * 3 + ((k + 1) % 3), i * 3 + 3 + k, i * 3 + ((k + 1) % 3), i * 3 + 3 + ((k + 1) % 3), i * 3 + 3 + k);
  for (let f = 0; f < FLAGS; f++) {
    const b = RINGS * 3 + f * 3;
    for (let k = 0; k < 3; k++) tint.set(rags[f], (b + k) * 3);
    index.push(b, b + 1, b + 2);
  }
  const place = new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', place);
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2));
  geo.setAttribute('color', new T.BufferAttribute(tint, 3));
  geo.setIndex(index);
  const thread = new T.Mesh(geo, body.skin.material(null, { glow: 0.25 }));
  thread.frustumCulled = false;
  thread.matrixAutoUpdate = false;
  body.node.add(thread);

  const pose = new Pose(
    { lift: 0.1, bend: 0.06, curl: 0.04, pitch: 0, roll: 0, y: 0.55, nod: 0, wave: 1, sweep: 0, dead: 0 },
    { lift: [5, 0.7], bend: [4.4, 0.6], curl: [4, 0.5], pitch: [4, 0.9], roll: [3.2, 0.9], y: [4, 1], nod: [6, 0.9], wave: [3, 1], sweep: [4, 0.9], dead: [5, 0.8] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    face = new T.Vector3(0, 0, 1.1 * scale);
  const from = new T.Vector3(),
    to = new T.Vector3(),
    mid = new T.Vector3(),
    p = new T.Vector3(),
    d = new T.Vector3(),
    x = new T.Vector3(),
    z = new T.Vector3(),
    m = new T.Matrix4(),
    n = new T.Matrix4(),
    q = new T.Quaternion(),
    one = new T.Vector3(),
    wind = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const knot = body.point('Body', 0, -12, 14, 'knot'),
    back = body.point('Body', 0, 10, -10, 'back');
  let tick = rand() * 20,
    was: number | null = null,
    turnRate = 0;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      { act, actTime: t } = s,
      dead = s.dead || act === 'dead',
      flat = act === 'sleep' || act === 'lie' || (dead && s.grounded),
      speed = Math.hypot(s.vel.x, s.vel.z);
    tick += dt * (dead ? 0.2 : 0.8 + 0.6 * rig.taut + 0.05 * speed);
    if (was !== null && dt > 0) {
      const dy = Math.atan2(Math.sin(s.yaw - was), Math.cos(s.yaw - was)) / dt;
      turnRate += (clamp(dy, -2.5, 2.5) - turnRate) * (1 - Math.exp(-dt * 4));
    }
    was = s.yaw;
    body.rest(s.dt);
    pose.clear();
    const free = 1 - rig.level;
    // Leans into a turn, and points where it is going, up or down.
    pose.set({ roll: clamp(-turnRate * 0.85, -0.95, 0.95) * free, pitch: clamp(-s.vel.y * 0.11, -0.5, 0.5) * free, wave: 1 - 0.6 * rig.level });
    // Held by its middle, it bows like a bow.
    if (rig.taut > 0.02) pose.set({ lift: 0.1 + 0.34 * rig.taut, bend: 0.06 + 0.22 * rig.taut, curl: 0.04 - 0.3 * rig.taut });
    switch (act) {
      case 'sleep':
      case 'lie':
        pose.set({ lift: -0.05 + 0.025 * Math.sin(tick * 0.9), bend: -0.03, curl: act === 'sleep' ? 0.12 * smooth(Math.sin(tick * 0.31) * 6 - 4.6) * Math.sin(tick * 9) : 0, pitch: 0, roll: 0, y: 0.13, wave: 0, nod: 0.12 });
        break;
      case 'alert':
        // The whole of it snaps flat, and the head comes round.
        pose.set({ lift: 0.02 + 0.12 * Math.sin(t * 16) * Math.exp(-t * 3), bend: -0.12, curl: -0.1, nod: 0.5 });
        break;
      case 'flap':
      case 'flee': {
        const k = Math.sin(t * 7.5);
        pose.set({ lift: 0.16 + 0.42 * k, bend: 0.05 + 0.34 * Math.sin(t * 7.5 - 0.9), curl: 0.36 * Math.sin(t * 7.5 - 1.7), wave: 0.3 });
        break;
      }
      case 'dive':
        pose.set({ sweep: 0.55, lift: 0.3, bend: 0.1, curl: 0.2, wave: 0.4 });
        break;
      case 'eat':
        pose.set({ nod: -0.5 + 0.9 * Math.abs(Math.sin(t * 9)) });
        break;
    }
    if (dead) pose.set({ dead: 1, lift: flat ? -0.04 : 0.7, bend: flat ? -0.05 : 0.3, curl: flat ? 0.05 : 0.5, y: flat ? 0.13 : 0.5, wave: flat ? 0 : 2, pitch: flat ? 0 : 0.3, roll: flat ? 0.04 : 0.4 * Math.sin(tick * 4), nod: 0.4 });
    pose.step(dt);

    const wave = pose.get('wave');
    torso.move(0, pose.get('y') + 0.07 * wave * Math.sin(tick * 1.4)).turn(pose.get('pitch') + 0.04 * wave * Math.sin(tick * 1.4 + 0.6), 0, pose.get('roll'));
    for (const { s: side, j, lobe } of wings) {
      const lag = side > 0 ? 0 : 0.35;
      const r = (k: number) => Math.sin(tick * 2.1 - k * 0.95 - lag) * wave;
      j[0].turn(0, -side * -pose.get('sweep') * 0.6, side * (pose.get('lift') + 0.085 * r(0)));
      j[1].turn(0.05 * r(0.6), -side * -pose.get('sweep') * 0.5, side * (pose.get('bend') + 0.15 * r(1)));
      j[2].turn(0.1 * r(1.6), 0, side * (pose.get('curl') + 0.26 * r(2)));
      lobe.turn(0.25 * Math.sin(tick * 1.7 + side) - 0.2, side * 0.14 * Math.sin(tick * 1.1), 0);
    }
    gaze.step(body.node, face, dead ? null : s.look, dt, 0.7, 0.6, dead || flat ? 0 : 0.6, 5);
    neck.turn(pose.get('nod') + gaze.pitch.x, gaze.yaw.x * 0.8, gaze.yaw.x * -0.2);
    void blink.step(dt, s.mood);
    body.tell(0, dt);
    body.node.updateMatrixWorld(true);

    // The air it moves through pushes the tail back.
    wind.set(-s.vel.x, -s.vel.y * 0.6, -s.vel.z).multiplyScalar(1.5);
    wind.x += Math.sin(tick * 2.6) * 1.6;
    wind.y += Math.cos(tick * 2.1) * 1.8;
    tail.floor = flat || s.grounded ? { at: s.pos, up, gap: 0.05 } : null;
    tail.step(dt, wind, dead ? 0.1 : flat ? 0.05 : 1);

    // The stick, wherever it has been swung to, and what joins it to the knot.
    knot.getWorldPosition(from);
    if (rig.winder) to.copy(rig.winder);
    else to.copy(from).add(p.set(0, -rig.line, 0));
    d.copy(from).sub(to);
    const gap = d.length();
    if (gap < 1e-3) d.set(0, 1, 0);
    else d.divideScalar(gap);
    x.set(Math.cos(rig.turned), 0, -Math.sin(rig.turned));
    z.crossVectors(x, d).normalize();
    d.crossVectors(z, x);
    m.makeBasis(x, d, z).setPosition(to);
    n.copy(stick.o.parent!.matrixWorld).invert().multiply(m);
    n.decompose(stick.o.position, q, one);
    stick.o.quaternion.copy(q);
    stick.o.updateMatrixWorld(true);
    // Slack, it hangs in a curve that trails behind; pulled, it is a ruler.
    const slack = Math.max(0, rig.line - gap) * 0.5 + (1 - rig.taut) * 0.5;
    mid.copy(from).lerp(to, 0.5);
    if (flat || s.grounded) mid.addScaledVector(x, slack * 0.6).setY(s.pos.y + 0.04);
    else mid.y -= slack * 0.6;
    mid.addScaledVector(wind, (1 - rig.taut) * 0.035);
    const thin = 0.016;
    for (let i = 0; i < RINGS; i++) {
      const k = i / (RINGS - 1),
        a = (1 - k) * (1 - k),
        b = 2 * k * (1 - k),
        c = k * k;
      p.set(from.x * a + mid.x * b + to.x * c, from.y * a + mid.y * b + to.y * c, from.z * a + mid.z * b + to.z * c);
      const shiver = 0.05 * Math.sin(k * 9 + tick * (4 + 14 * rig.taut)) * Math.sin(k * Math.PI);
      p.x += shiver;
      for (let j = 0; j < 3; j++) {
        const w = (j * Math.PI * 2) / 3,
          o = (i * 3 + j) * 3;
        at[o] = p.x + Math.sin(w) * thin;
        at[o + 1] = p.y;
        at[o + 2] = p.z + Math.cos(w) * thin;
      }
      const f = (i - 2) / 3;
      if (Number.isInteger(f) && f >= 0 && f < FLAGS) {
        const o = (RINGS * 3 + f * 3) * 3,
          long = 0.42,
          w = Math.atan2(wind.x, wind.z) + 0.5 * Math.sin(tick * 3 + f * 2);
        at.set([p.x, p.y + 0.09, p.z, p.x, p.y - 0.09, p.z, p.x + Math.sin(w) * long, p.y - 0.04 + 0.08 * Math.sin(tick * 5 + f), p.z + Math.cos(w) * long], o);
      }
    }
    place.needsUpdate = true;
    // The string is in the world's own measure.
    thread.matrix.copy(body.node.matrixWorld).invert();
    thread.updateMatrixWorld(true);
  };

  const rig: Flyer = {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Neck', 0, -4, 70, 'mouth'),
    eye: body.point('Neck', 0, 4, 21, 'eye'),
    rider: back,
    size: { radius: 1.1 * scale, height: 1.0 * scale, length: 5 * scale },
    winder: null,
    turned: 0,
    taut: 0,
    level: 0,
    line: mix(6.6, 7.6, rand()) * scale,
    update,
    flash: (v) => body.struck(v, 0.12),
    dispose() {
      geo.dispose();
      body.dispose();
    },
  };
  return rig;
};
export default kite;
