/**
 * The Verger's body: a round felt gown on two flat slippers, and a lamp worn over the head. It waddles. The lamp says where it is looking
 * (a fan on the floor, cut short by walls) and how sure it is (cream, then red). The lamp can be taken off it: the brain gives it a place.
 */
import * as T from 'three';
import type { Solids } from '../../game/solids';
import type { Rig, RigMaker, RigState, V3 } from '../../game/types';
import url from '../../models/Verger.glb?url';
import { Foot } from '../../people/figure';
import { Blink, Body, Gaze, mix, Pose, pulse, ramp, Spring } from './kit';

export interface VergerRig extends Rig {
  /** Where the flame is, and how the glass looks (what `Lantern` asks for). */
  lamp: T.Object3D;
  flame(on: number, red: number): void;
  /** Where the lamp has been taken to, in the world, and which way it faces there. Null: on its own head. */
  carried: { at: V3; yaw: number } | null;
  /** How far it can see and half how wide, radians. Drawn on the floor. */
  sees: { range: number; half: number };
}

/** Floor under the fan, above it enough not to fight with it. */
const LIFT = 0.035;
const SPOKES = 18;
const want3 = new T.Color(),
  eye = new T.Vector3(),
  way = new T.Vector3(),
  want = new T.Vector3(),
  over = new T.Vector3(),
  quat = new T.Quaternion(),
  turned = new T.Quaternion(),
  UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0);

export function fanMaterial(tint: T.Color) {
  return new T.ShaderMaterial({
    uniforms: { uTint: { value: tint }, uOn: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aFar;
      varying float vFar;
      void main(){ vFar = aFar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint; uniform float uOn; varying float vFar;
      void main(){
        // A wash that thins with distance, and a brighter lip where it stops seeing.
        float a = (1. - vFar) * .17 + smoothstep(.9, .96, vFar) * .26;
        gl_FragColor = vec4(uTint * a * uOn, 1.);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
}

const verger: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 2.2),
    { rand, node, scale } = body,
    j = (n: string) => body.joint(n);
  const hips = j('Hips'),
    belly = j('Belly'),
    hem = j('Hem'),
    chest = j('Chest'),
    bands = j('Bands'),
    neck = j('Neck'),
    head = j('Head'),
    keys = j('Keys'),
    lamp = j('Lamp'),
    lidT = j('LidT'),
    lidB = j('LidB');
  const arms = (['L', 'R'] as const).map((k, i) => ({ s: i ? -1 : 1, arm: j('Arm' + k), fore: j('Fore' + k), hand: j('Hand' + k), foot: j('Foot' + k) }));
  const finger = j('Finger1'),
    thumb = j('Thumb1');
  const flame = body.point('Flame'),
    mouth = body.point('Pinch');
  let lens: T.ShaderMaterial | null = null;
  const meshes: T.Object3D[] = [];
  body.root.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return;
    meshes.push(o);
    const m = o.material as T.ShaderMaterial;
    if (m.name === 'lens') lens = m;
  });

  const tint = new T.Color(0xffd88a),
    fanMat = fanMaterial(tint),
    geo = new T.BufferGeometry(),
    pos = new Float32Array((SPOKES + 2) * 3),
    far = new Float32Array(SPOKES + 2),
    index: number[] = [];
  for (let i = 1; i <= SPOKES; i++) index.push(0, i, i + 1);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('aFar', new T.BufferAttribute(far, 1));
  geo.setIndex(index);
  const fan = new T.Mesh(geo, fanMat);
  fan.frustumCulled = false;
  fan.renderOrder = 3;
  node.add(fan);

  const feet = [new Foot(new T.Vector3(0.14, 0, 0.04), 0.34, 0.07, 0.2), new Foot(new T.Vector3(-0.14, 0, 0.04), 0.34, 0.07, 0.2)];
  const local = [new T.Vector3(), new T.Vector3()];
  const pose = new Pose(
    {
      lean: 0.02,
      drop: 0,
      roll: 0,
      nod: 0, // lamp forward and down
      turn: 0,
      cock: 0, // lamp to the side
      shut: 0, // the lids
      // Each arm: forward, out, and the elbow.
      lf: 0,
      lo: 0,
      lb: 0,
      rf: 0.15,
      ro: 0,
      rb: 0,
      point: 0, // the finger, stuck out
      fall: 0,
    },
    { lean: [9, 0.7], drop: [14, 0.6], nod: [11, 0.6], cock: [10, 0.45], shut: [22, 1], rf: [17, 0.55], rb: [17, 0.6], lf: [13, 0.65], lb: [13, 0.65], fall: [8, 0.6] },
  );
  const gaze = new Gaze(rand),
    blink = new Blink(rand),
    sway = new Spring(),
    top = { x: new Spring(), z: new Spring() },
    jingle = new Spring(),
    was = new T.Vector3(),
    push = new T.Vector3();
  let solids: Solids | null = null,
    lit = 1,
    red = 0,
    looked = 0,
    shown = 0;
  const reaches = new Float32Array(SPOKES + 1);

  /** The fan: rays from the lamp, stopped by whatever stops sight. */
  function beam(s: RigState) {
    const { range, half } = rig.sees;
    const on = shown * lit;
    fan.visible = on > 0.03 && range > 0;
    if (!fan.visible) return;
    fanMat.uniforms.uOn.value = on;
    const heading = pose.get('turn') + gaze.yaw.x;
    if ((looked -= s.dt) <= 0 && solids) {
      looked = 0.12;
      eye.copy(s.pos).setY(s.pos.y + 1.1);
      for (let i = 0; i <= SPOKES; i++) {
        const a = s.yaw + heading + half * ((i / SPOKES) * 2 - 1);
        way.set(Math.sin(a), 0, Math.cos(a));
        const h = solids.ray(eye, way, range);
        let far = h ? h.distance : range;
        // Light needs something to fall on: it stops where the floor does.
        for (let d = 1.5; d < far; d += 1.5) {
          over.set(s.pos.x + way.x * d, s.pos.y + 0.4, s.pos.z + way.z * d);
          if (!solids.ray(over, DOWN, 0.9)) far = d - 0.75;
        }
        reaches[i] = far;
      }
    }
    pos.set([0, LIFT, 0.25], 0);
    far[0] = 0;
    for (let i = 0; i <= SPOKES; i++) {
      const a = heading + half * ((i / SPOKES) * 2 - 1),
        r = Math.min(range, reaches[i] || range);
      pos.set([Math.sin(a) * r, LIFT, Math.cos(a) * r], (i + 1) * 3);
      far[i + 1] = r / range;
    }
    geo.attributes.position.needsUpdate = geo.attributes.aFar.needsUpdate = true;
  }

  function act(s: RigState) {
    const t = s.time + (seed ?? 0),
      p = s.actPhase,
      a = s.dead ? 'dead' : s.act,
      speed = Math.hypot(s.vel.x, s.vel.z),
      step = (local[0].z - local[1].z) / scale;
    pose.clear();
    // Arms swing against the slippers, the rod held out in front like something hot.
    pose.set({ lf: -step * 1.5, rf: 0.15 + step * 0.5, lean: Math.min(0.16, speed * 0.06) });
    switch (a) {
      case 'alert':
        // Leans in, lamp first, one finger up: wait.
        pose.set({ lean: 0.24, nod: 0.12, lf: 1.5, lo: 0.25, lb: 1.3, point: 1, rf: 0.5, drop: 0.02 });
        break;
      case 'windup': {
        // Rod right up over the lamp, and the other hand pointing at you.
        const k = ramp(p, 0, 0.55);
        pose.set({ lean: -0.14 * k, rf: mix(0.3, 2.9, k), ro: 0.3 * k, rb: 0.5 * k, lf: 1.45, lb: 0.1, point: 1, nod: -0.1, drop: 0.05 * k });
        break;
      }
      case 'attack':
        pose.set({ lean: 0.34, rf: mix(2.9, 0.55, ramp(p, 0, 0.5)), rb: 0.05, lf: -0.5, lo: 0.5, nod: 0.18, drop: 0.1 });
        break;
      case 'recover':
        pose.set({ lean: 0.28, rf: 0.6, lf: 0.2, drop: 0.07, cock: Math.sin(s.actTime * 6) * 0.08 });
        break;
      case 'call':
        // Tut. Two short ones: the finger comes down twice.
        pose.set({ lf: 1.7 - 0.5 * (pulse(p, 0.1, 0.2, 0.3, 0.4) + pulse(p, 0.5, 0.6, 0.7, 0.8)), lo: 0.15, lb: 1.1, point: 1, nod: 0.1 * pulse(p, 0.1, 0.25, 0.7, 0.9), rf: 1.0, ro: 0.3 });
        break;
      case 'grope':
        // Without its head: both hands going over the place where it was, then feeling ahead.
        {
          const k = Math.max(0, Math.sin(t * 1.3));
          pose.set({ lf: mix(1.5, 2.6, k) + Math.sin(t * 7) * 0.25 * k, rf: mix(1.35, 2.7, k) - Math.sin(t * 7) * 0.25 * k, lb: mix(0.2, 1.9, k), rb: mix(0.2, 1.7, k), lo: mix(-0.15, 0.35, k), ro: mix(-0.15, 0.35, k), lean: mix(0.2, -0.05, k), cock: Math.sin(t * 2.3) * 0.3, turn: Math.sin(t * 0.9) * 0.6 });
        }
        break;
      case 'polish': {
        // What it does when it is sure it is alone: breathes on the glass and goes round it with both cuffs, eyes half shut with the pleasure.
        const huff = pulse((t * 0.45) % 1, 0, 0.12, 0.2, 0.3),
          rub = t * 9 * (1 - huff);
        pose.set({ lf: 2.05 + Math.sin(rub) * 0.22, rf: 2.05 - Math.sin(rub) * 0.22, lo: -0.38 + Math.cos(rub) * 0.16, ro: -0.38 - Math.cos(rub) * 0.16, lb: 1.5, rb: 1.5, shut: 0.62 + huff * 0.35, nod: -0.16 * huff + 0.1, lean: 0.06 - 0.14 * huff, cock: Math.sin(t * 1.1) * 0.14, roll: Math.sin(rub) * 0.025 });
        break;
      }
      case 'read':
        // A notice, close to, one line at a time.
        pose.set({ lean: 0.26, nod: 0.24 + Math.max(0, Math.sin(t * 2.2)) * 0.05, turn: ((t * 0.3) % 1) * 0.5 - 0.25, lf: 1.25 + Math.sin(t * 1.9) * 0.08, lb: 1.0, lo: -0.1, point: 1, rf: -0.25, rb: 0.3, drop: 0.03 });
        break;
      case 'conduct': {
        const beat = t * 3.4;
        pose.set({ rf: 1.9 + Math.sin(beat * 2) * 0.35, ro: 0.3 + Math.sin(beat) * 0.55, rb: 0.6, lf: 1.0, lo: 0.6 + Math.sin(beat * 0.5) * 0.2, lb: 1.0, shut: 0.82, cock: Math.sin(beat) * 0.16, roll: Math.sin(beat) * 0.07, lean: -0.05 });
        break;
      }
      case 'stagger':
        pose.set({ lean: -0.3, cock: Math.sin(s.actTime * 11) * 0.4, lf: 0.9, lo: 1.1, rf: 0.7, ro: 1.0, shut: 0.55, drop: 0.08 });
        break;
      case 'flee':
        pose.set({ lean: 0.3, lf: 2.3, lb: 2.0, lo: 0.3, rf: -0.6, nod: 0.1 });
        break;
      case 'sleep':
        pose.set({ drop: 0.2, lean: 0.2 + Math.sin(t * 1.4) * 0.025, nod: 0.3, cock: 0.14, shut: 1, lf: 0.8, lo: -0.35, lb: 0.9, rf: 0.75, ro: -0.35, rb: 0.9 });
        break;
      case 'dead':
        pose.set({ fall: 1, shut: 1, lf: 0.4, lo: 1.3, rf: 0.2, ro: 1.2 });
        break;
      default: {
        const calm = 1 - Math.min(1, speed * 2);
        // Listening is not its trade: it looks, slowly, one side and then the other.
        pose.set({ turn: Math.sin(t * 0.5) * 0.75 * calm, cock: Math.sin(t * 0.37) * 0.04 });
      }
    }
    if (pose.get('shut') < 0.5) pose.add('shut', blink.step(s.dt, s.mood));
    pose.step(s.dt);
  }

  const rig: VergerRig = {
    node,
    skin: body.skin,
    mouth,
    eye: flame,
    lamp: flame,
    size: { radius: 0.42 * scale, height: 1.42 * scale, length: 0.8 * scale },
    carried: null,
    sees: { range: 9, half: 0.5 },
    onStep: null,
    feet: arms.map((a) => a.foot.o),
    world(s) {
      solids = s;
      for (const f of feet) f.solids = s;
    },
    update(s) {
      const dt = Math.min(s.dt, 0.05);
      body.rest(dt);
      push.copy(s.vel).sub(was);
      was.copy(s.vel);
      push.applyQuaternion(quat.copy(node.quaternion).invert());
      top.x.v -= push.z * 1.1;
      top.z.v += push.x * 1.1;

      const still = s.dead || s.act === 'sleep';
      for (const [i, foot] of feet.entries()) {
        if (foot.step(dt, node, s.vel, !still && s.grounded && feet[1 - i].t >= 1)) {
          jingle.v += i ? 2 : -2;
          top.z.v += i ? 0.5 : -0.5;
          rig.onStep?.(i, foot.at, 0.4);
        }
        foot.local(node, local[i]);
      }
      act(s);
      const look = s.look && !still && s.act !== 'grope' && s.act !== 'conduct' ? s.look : null;
      gaze.step(node, way.set(0, 1.15, 0), look, dt, 1.0, 0.5, 0, 8);

      // The waddle: it rolls over on to whichever slipper is down.
      const up0 = local[0].y,
        up1 = local[1].y,
        roll = sway.to(pose.get('roll') + (up0 - up1) * 1.5, dt, 14, 0.55),
        { lean, drop, fall } = { lean: pose.get('lean'), drop: pose.get('drop'), fall: pose.get('fall') };
      hips.move(0, -drop + (up0 + up1) * 0.25, 0).turn(lean * 0.5 - fall * 1.45, 0, roll);
      if (fall) hips.move(0, -0.02 * fall, -0.2 * fall);
      belly.turn(lean * 0.3, 0, -roll * 0.35);
      hem.turn(-lean * 0.55 + Math.min(0.14, Math.hypot(s.vel.x, s.vel.z) * 0.07), 0, -roll * 1.2 + top.z.x * 0.1);
      chest.turn(lean * 0.2, pose.get('turn') * 0.25, -roll * 0.2);
      bands.turn(top.x.x * 0.2 - lean * 0.6, 0, -roll);
      keys.turn(jingle.to(0, dt, 11, 0.12) * 0.12, 0, jingle.x * 0.18);
      const breath = 1 + Math.sin(s.time * 1.9) * 0.01;
      belly.o.scale.set(breath, 1, breath);

      top.x.to(0, dt, 9, 0.22);
      top.z.to(0, dt, 9, 0.22);
      const yaw = pose.get('turn') * 0.75 + gaze.yaw.x;
      neck.turn(pose.get('nod') + gaze.pitch.x - lean * 0.6 + top.x.x * 0.14, yaw * 0.55, 0);
      head.turn(0, yaw * 0.45, pose.get('cock') - roll * 0.5 + top.z.x * 0.14);
      lidT.turn(1.29 * pose.get('shut'));
      lidB.turn(-1.29 * pose.get('shut'));

      for (const [i, a] of arms.entries()) {
        const f = pose.get(i ? 'rf' : 'lf'),
          o = pose.get(i ? 'ro' : 'lo');
        a.arm.swing(-f, 0, a.s * o);
        a.fore.turn(-pose.get(i ? 'rb' : 'lb'));
        const at = local[i];
        a.foot.o.position.set(at.x / scale, at.y / scale + 0.08, at.z / scale);
        a.foot.turn(feet[i].t < 1 ? Math.sin(feet[i].t * Math.PI * 2) * 0.3 : 0);
        if (fall) {
          a.foot.o.position.lerp(want.set(a.s * 0.17, 0.1, 0.42), Math.min(1, fall));
          a.foot.turn(-1.3 * fall);
        }
      }
      const point = pose.get('point');
      finger.turn(0, 0, -0.5 * point);
      thumb.turn(0, 0, -0.5 * point);

      // Taken: the drum goes where it is told, level, and the head below is just a cork.
      if (rig.carried) {
        node.updateWorldMatrix(true, false);
        head.o.updateWorldMatrix(true, false);
        lamp.o.position.copy(rig.carried.at);
        head.o.worldToLocal(lamp.o.position);
        head.o.getWorldQuaternion(turned).invert();
        lamp.o.quaternion.copy(turned).multiply(quat.setFromAxisAngle(UP, rig.carried.yaw));
      } else if (s.dead) lamp.move(0, -0.06 * fall, 0.04 * fall).turn(0.2 * fall, 0, 0.7 * fall);
      for (const m of meshes) m.frustumCulled = !rig.carried;

      body.tell(s.act === 'windup' ? ramp(s.actPhase, 0.05, 0.35) : s.act === 'attack' && s.actPhase < 0.5 ? 1 : 0, dt);
      const showing = !rig.carried && !still && s.act !== 'conduct' && s.act !== 'stagger' ? 1 - pose.get('shut') * 0.9 : 0;
      shown += (showing - shown) * (1 - Math.exp(-dt * 7));
      beam(s);
    },
    flame(on, hot) {
      lit = on;
      red = hot;
      tint.set(0xffd88a).lerp(want3.setRGB(1, 0.16, 0.06), red);
      if (lens) lens.uniforms.uGlow.value = on * 0.92;
    },
    flash(v) {
      body.struck(v, 0.14);
      if (v > 0.5) {
        top.x.v += 4;
        top.z.v += (rand() - 0.5) * 8;
      }
    },
    dispose() {
      geo.dispose();
      fanMat.dispose();
      body.dispose();
    },
  };
  return rig;
};
export default verger;
