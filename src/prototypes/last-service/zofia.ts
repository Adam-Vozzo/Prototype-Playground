import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './zofia.glb?url';

const V = T.Vector3;
const down = new V(0, -1, 0);
// Bend a two-link chain on a named side of the root-to-goal axis.
// At full extension, preserve both segment lengths and let the tip miss.
function joint(root: T.Vector3, tip: T.Vector3, pole: T.Vector3, a: number, b: number) {
  const axis = tip.clone().sub(root);
  const d = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.00001, a + b);
  axis.normalize();
  const u = (a * a + d * d - b * b) / (2 * d);
  pole.addScaledVector(axis, -axis.dot(pole)).normalize();
  return root
    .clone()
    .addScaledVector(axis, u)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - u * u)));
}

export async function zofia() {
  const root = new T.Group();
  const model = (await new GLTFLoader().loadAsync(url)).scene;
  root.add(model);
  const mesh = (name: string) =>
    model.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
  const portrait = mesh('Face').material.map!.clone();
  portrait.minFilter = T.LinearFilter;
  portrait.magFilter = T.NearestFilter;
  portrait.generateMipmaps = false;
  portrait.needsUpdate = true;
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      // Diffuse wool, with a little painted fill for the dark corners of Dom.
      const map = o.name === 'Face' ? portrait : o.material.map;
      map.magFilter = T.NearestFilter;
      const fill = o.name === 'Face' ? 0.57 : o.name === 'Neck' ? 0.45 : o.name === 'Waves' ? 0.32 : 0.24;
      o.material = new T.MeshLambertMaterial({
        map,
        side: T.DoubleSide,
        emissiveMap: map,
        emissive: new T.Color().setScalar(fill),
        color: new T.Color().setScalar(0.68),
      });
    }
  });
  const pivot = (name: string, x: number, y: number, z: number) => {
    const o = mesh(name);
    o.geometry.translate(-x, -y, -z);
    o.position.set(x, y, z);
    return o;
  };
  const group = (y: number) => {
    const g = new T.Group();
    g.position.y = y;
    model.add(g);
    return g;
  };
  const hips = group(0.93),
    chest = group(1.07),
    head = group(1.52);
  for (const name of ['Belt', 'Train']) hips.attach(mesh(name));
  for (const name of ['Waves', 'Face', 'Radio']) head.attach(mesh(name));
  for (const name of ['Neck', 'Braid', 'Yoke', 'Gown']) chest.attach(mesh(name));
  chest.attach(head);
  const yoke = mesh('Yoke').geometry,
    pos = yoke.attributes.position,
    base = pos.clone();
  const gown = mesh('Gown').geometry,
    seam = gown.attributes.position,
    pattern = seam.clone();
  const train = mesh('Train').geometry,
    cloth = train.attributes.position,
    cut = cloth.clone();
  const inverseChest = new T.Quaternion();
  const limbs = ([1, -1] as const).map((s) => {
    const id = s === 1 ? 'A' : 'B';
    const arm = pivot('Sleeve' + id, s * 0.4158, 1.378, 0),
      hand = pivot('Hand' + id, s * 0.6641, 1.378, 0);
    // Cup the glove from its knuckle line. Only the outer fingers curl fully,
    // so the index can still approach the tuning stud. Preserve arc length.
    const fingers = hand.geometry.attributes.position.clone();
    for (let i = 0; i < fingers.count; i++) {
      const x = s * fingers.getX(i);
      if (x <= 0.078) continue;
      const y = fingers.getY(i);
      const r = T.MathUtils.lerp(0.13, 0.067, T.MathUtils.smoothstep(fingers.getZ(i), -0.042, 0.036));
      const a = (x - 0.078) / r;
      fingers.setXY(i, s * (0.078 + (r + y) * Math.sin(a)), (r + y) * Math.cos(a) - r);
    }
    hand.geometry.morphAttributes.position = [fingers as T.BufferAttribute];
    hand.updateMorphTargets();
    chest.add(arm, hand);
    return {
      s,
      arm,
      hand,
      leg: pivot('Leg' + id, s * 0.09, 0.93, 0),
      boot: pivot('Boot' + id, s * 0.09, 0.51, 0),
      foot: pivot('Foot' + id, s * 0.09, 0.09, 0),
      axis: new V(s, 0, 0),
      shoulder: new V(s * 0.148, 0.308, 0),
      upper: new T.Quaternion(),
      sweep: new V(),
    };
  });
  const faceUV = mesh('Face').geometry.attributes.uv,
    openUV = faceUV.clone();
  let last = 0,
    settle = 0,
    shut = false;
  function blink(closed: boolean) {
    if (closed === shut) return;
    shut = closed;
    for (let i = 0; i < openUV.count; i++) {
      const u = openUV.getX(i),
        v = openUV.getY(i);
      faceUV.setXY(i, closed ? 0.25 + u * 0.5 : u, closed ? 0.5 * v : v);
    }
    faceUV.needsUpdate = true;
  }
  function pose(
    t: number,
    walk: number,
    mode: 'idle' | 'neutral' | 'ride' | 'aim' | 'dead',
    near = false,
  ) {
    const rest = mode === 'neutral',
      dead = mode === 'dead',
      active = rest || dead ? 0 : 1;
    const dt = Math.min(0.066, Math.abs(t - last));
    last = t;
    settle = rest ? 0 : T.MathUtils.damp(settle, near ? 1 : 0, 3.7, dt);
    blink(
      dead ||
        (!rest &&
          (Math.cos(((t - 1.36) * Math.PI) / 4) > 0.9988 ||
            Math.cos(((t - 5.09) * Math.PI) / 4) > 0.9983)),
    );
    const still = active * (1 - walk),
      cycle = (t * Math.PI) / 4;
    const breath = Math.sin(cycle * 3) * active;
    const step = t * 8,
      travel = walk * active;
    const sway = still * (0.054 + 0.009 * Math.sin(cycle)) + travel * 0.027 * Math.cos(step);
    const bend = still * (0.067 + 0.008 * breath) + travel * 0.035 * Math.cos(step);
    const advance = travel * Math.sin(step);
    const listen = still * (1 - settle) * T.MathUtils.smoothstep(Math.cos(cycle), -0.5, 0.62);
    model.rotation.x = dead ? -Math.PI / 2 : 0;
    model.position.y = dead ? 0.22 : 0;
    hips.position.set(
      sway,
      0.93 - 0.019 * still - travel * (0.034 + 0.017 * Math.cos(step) ** 2),
      -0.008 * active,
    );
    hips.rotation.set(0, -0.135 * still - 0.12 * advance, bend);
    chest.position.set(0, 0.14, 0).applyQuaternion(hips.quaternion).add(hips.position);
    chest.rotation.set(
      -0.065 * still - 0.115 * travel + 0.019 * breath,
      0.21 * still + 0.14 * advance,
      -bend - 0.041 * listen - 0.046 * settle * still,
      'YXZ',
    );
    head.scale.setScalar(0.89);
    head.rotation.set(
      -0.14 * listen + 0.025 * breath - 0.04 * settle * active,
      -0.222 * still + 0.09 * still * Math.sin(cycle) - 0.09 * advance,
      -0.144 * listen + 0.147 * settle * active + 0.047 * breath,
      'YXZ',
    );
    for (const { s, arm, hand, leg, boot, foot, axis, shoulder, upper } of limbs) {
      // Lower the forearm through an arc in front of the coat before running.
      const call = s === 1 ? listen : 0;
      const radio = new V(0.1696, 0.108, -0.052)
        .multiplyScalar(head.scale.x)
        .applyQuaternion(head.quaternion)
        .add(head.position);
      const hint =
        s === 1
          ? new V(0.55, -0.8, 0.48)
              .lerp(new V(0.48, -0.54, 0.68), settle * still)
              .lerp(new V(0.91, -0.75, -0.84), call)
          : new V(-0.49, 0, 1);
      const goal = new V(
        s * (0.237 + 0.018 * breath),
        -0.354 + 0.061 * travel,
        -0.166 - 0.034 * breath + 0.205 * advance * s,
      );
      if (s < 0) goal.set(-0.224, -0.31 + 0.031 * travel, -0.182 - 0.023 * breath - 0.205 * advance);
      if (s === 1) goal.lerp(new V(0.063, -0.149 + 0.014 * breath, -0.207), settle * still);
      goal.lerp(radio, call);
      goal.z -= 0.334 * Math.sin(Math.PI * call);
      const elbow = rest ? new V(0.4158 * s, 0.308, 0) : joint(shoulder, goal, hint, 0.2678, 0.388);
      upper.setFromUnitVectors(axis, elbow.clone().sub(shoulder).normalize());
      arm.position.copy(elbow);
      const fore = rest ? axis : goal.sub(elbow).normalize();
      arm.quaternion.setFromUnitVectors(axis, fore);
      hand.position.copy(elbow).addScaledVector(fore, 0.2483);
      hand.quaternion.copy(arm.quaternion);
      hand.morphTargetInfluences![0] = rest ? 0 : 0.78 - 0.65 * call + 0.09 * breath;
      if (!rest) {
        hand.rotateX(s * (0.24 - 0.79 * call));
        hand.rotateY(s * 0.13 * (1 - call));
      }
      // The sole stays on the floor through a quiet weight shift.
      const contact = s * Math.sin(step),
        lift = Math.max(0, s * Math.cos(step));
      leg.position
        .set(s * 0.09, 0, 0)
        .applyQuaternion(hips.quaternion)
        .add(hips.position);
      foot.position.set(
        s * 0.09 + (s < 0 ? 0.014 * still : 0),
        0.09 + 0.087 * travel * lift * lift,
        (s < 0 ? -0.171 * still : 0) - travel * 0.176 * contact,
      );
      foot.rotation.y = -s * ((s > 0 ? 0.43 : 0.08) * still + 0.04 * travel);
      const knee = joint(leg.position, foot.position, new V(-s * 0.085, 0, -1), 0.42, 0.42);
      leg.quaternion.setFromUnitVectors(down, knee.clone().sub(leg.position).normalize());
      boot.position.copy(knee);
      boot.quaternion.setFromUnitVectors(down, foot.position.clone().sub(knee).normalize());
    }
    // Measure each knee in the pattern's hip-local frame. The two fronts
    // follow different legs. The waist stays sewn to the belt, while the
    // train loses the knee bend smoothly below the calves.
    const inverseHip = hips.quaternion.clone().invert();
    for (const limb of limbs) {
      limb.sweep.copy(limb.boot.position).sub(hips.position).applyQuaternion(inverseHip);
      limb.sweep.x -= limb.s * 0.09;
    }
    const a = limbs[0].sweep,
      b = limbs[1].sweep;
    for (let i = 0; i < cut.count; i++) {
      const x = cut.getX(i),
        y = cut.getY(i),
        z = cut.getZ(i);
      const side = T.MathUtils.smoothstep(x, -0.085, 0.085);
      const weight = T.MathUtils.clamp((0.965 - y) / 0.46, 0, 1) * T.MathUtils.smoothstep(y, 0.094, 0.53);
      const dx = weight * T.MathUtils.lerp(b.x, a.x, side);
      const dz = weight * T.MathUtils.lerp(b.z, a.z, side);
      const tail = (1 - T.MathUtils.smoothstep(y, 0.12, 0.63)) * active;
      cloth.setXYZ(
        i,
        x + dx + tail * (0.017 * breath + 0.055 * travel * Math.cos(step)),
        y,
        z + dz + tail * (0.04 * travel + 0.012 * breath),
      );
    }
    cloth.needsUpdate = true;
    train.computeVertexNormals();
    // The sleeve opening is welded to the yoke. Skin its boundary through the turn.
    const v = new V(),
      target = new V();
    for (let i = 0; i < base.count; i++) {
      v.fromBufferAttribute(base, i);
      const { shoulder, upper } = limbs[v.x > 0 ? 0 : 1];
      target.copy(v);
      target.y -= 1.07;
      target.sub(shoulder).applyQuaternion(upper).add(shoulder);
      target.y += 1.07;
      v.lerp(target, T.MathUtils.smoothstep(Math.abs(v.x), 0.091, 0.209));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    // Keep the lower jacket tucked under the belt while the shoulders twist.
    inverseChest.copy(chest.quaternion).invert();
    for (let i = 0; i < pattern.count; i++) {
      v.fromBufferAttribute(pattern, i);
      const influence = 1 - T.MathUtils.smoothstep(v.y, 1.08, 1.23);
      if (!influence) continue;
      target.copy(v);
      target.y -= 1.07;
      target.applyQuaternion(hips.quaternion).applyQuaternion(inverseChest);
      target.y += 1.07;
      v.lerp(target, influence);
      seam.setXYZ(i, v.x, v.y, v.z);
    }
    seam.needsUpdate = true;
    gown.computeVertexNormals();
    pos.needsUpdate = true;
    yoke.computeVertexNormals();
  }
  pose(0, 0, 'idle');
  return { root, pose };
}
