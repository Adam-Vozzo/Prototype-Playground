import * as T from 'three';
import { bake, ball, box, enamel, group, ink, instances, mesh, rod, shadow, v } from './shapes';
import type { Flock } from './flock';

const colours = [0xff3869, 0x35ebff, 0xff8dfa, 0xa785ff, 0xff9032, 0xc5ff25];
const black = 0x180e36,
  white = 0xfff9e1;

// Pivot each piece about its joint before instancing. A whole crowd shares one
// geometry per moving part, including the gleams on both eyes and the cheeks.
function face() {
  const eyes = new T.Group(),
    blush = new T.Group();
  for (const s of [-1, 1]) {
    ball(eyes, black, s * 0.11, 0, 0, 0.061, 0.089, 0.045, 9);
    ball(eyes, white, s * 0.11 - 0.014, 0.031, 0.038, 0.023, 0.027, 0.012, 6);
    ball(blush, 0xff406b, s * 0.176, -0.041, 0.19, 0.051, 0.025, 0.025, 7).rotation.y = s * 0.59;
  }
  return { eyes: bake(eyes), blush: bake(blush) };
}

function feeler() {
  const g = new T.Group();
  rod(g, ink, v(0, 0, 0), v(0, 0.265, 0), 0.018, 0.015, 6);
  ball(g, 0xffeb54, 0, 0.282, 0, 0.083, 0.087, 0.083, 8);
  return bake(g);
}

export function crowd(scene: T.Scene) {
  const coloursLit = colours.map((c) => new T.Color(c));
  const stolen = coloursLit.map((c) => c.clone().multiply(new T.Color(0.46, 0.23, 0.65)));
  const clay = new T.MeshPhongMaterial({ shininess: 24, specular: 0x292339 });
  const mat = enamel();
  const features = face();
  const body = instances(scene, new T.SphereGeometry(1, 12, 9), clay, 300);
  const arms = instances(scene, new T.SphereGeometry(1, 8, 6).translate(0, -0.68, 0), clay, 600);
  const feet = instances(scene, new T.SphereGeometry(1, 8, 6), new T.MeshPhongMaterial({ color: ink }), 600);
  const legs = instances(scene, new T.CylinderGeometry(0.034, 0.036, 1, 6), feet.material, 600);
  const up = v(0, 1, 0),
    shin = v(0, 0, 0);
  const eyes = instances(scene, features.eyes, mat, 300);
  const cheeks = instances(scene, features.blush, mat, 300);
  const stalk = instances(scene, feeler(), mat, 300);
  const ears = instances(scene, new T.SphereGeometry(1, 9, 6).translate(0, 0.6, 0), clay, 600);
  const inner = instances(
    scene,
    new T.SphereGeometry(1, 7, 5).translate(0, 0.99, 1.63),
    new T.MeshPhongMaterial({ color: 0xffb1ca }),
    600,
  );
  const tips = instances(scene, new T.SphereGeometry(1, 8, 6), clay, 600);
  const stems = instances(
    scene,
    new T.CylinderGeometry(0.016, 0.018, 0.264, 6).translate(0, 0.132, 0),
    new T.MeshPhongMaterial({ color: ink }),
    600,
  );
  const shade = shadow(scene, 300);
  const glints = instances(scene, new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xffff92 }), 300);
  const interference = instances(
    scene,
    new T.TorusGeometry(0.104, 0.026, 4, 12),
    new T.MeshBasicMaterial({ color: 0xff51ee }),
    300,
  );
  const batches = [
    body,
    arms,
    feet,
    legs,
    eyes,
    cheeks,
    stalk,
    ears,
    inner,
    tips,
    stems,
    shade,
    glints,
    interference,
  ];
  const pose = new T.Object3D();
  const part = new T.Matrix4(),
    flat = new T.Matrix4(),
    pivot = new T.Matrix4(),
    torso = new T.Matrix4();
  const heights = [0.294, 0.312, 0.268, 0.333, 0.278, 0.303];
  const feetPhase = new Float32Array(300);
  const sides = [-1, 1];
  let prev = 0;

  function place(
    batch: T.InstancedMesh,
    base: T.Matrix4,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    rz = 0,
    tint?: T.Color,
  ) {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, 0, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    part.multiplyMatrices(base, pose.matrix);
    if (tint) batch.setColorAt(batch.count, tint);
    batch.setMatrixAt(batch.count++, part);
  }

  return (game: Flock, yaw: number, surge: number, frame?: (x: number, z: number) => T.Matrix4) => {
    for (const b of batches) b.count = 0;
    const t = game.time;
    const dt = Math.max(0, Math.min(0.1, t - prev));
    prev = t;
    game.fuzzies.forEach((f, i) => {
      if (f.state === 'tuned') return;
      const base = frame ? frame(f.x, f.z) : flat.makeTranslation(f.x, 0, f.z);
      const type = i % 6,
        gait = type % 3;
      const color = (f.stolen ? stolen : coloursLit)[type];
      const flying = f.state === 'flying',
        follow = f.state === 'following';
      const speed = Math.hypot(f.vx, f.vz);
      const travel = flying ? 0 : Math.min(1, speed * 0.66);
      const size = (0.88 + ((i * 31) % 17) * 0.02) * (flying ? 1.38 : 1 + surge * surge * 1.23);
      // Short waddles, feet-together bounds, or one high skip and one low step.
      // Open the stride for a sprint so a fast walker never vibrates in place.
      const stride = (gait === 1 ? 1.31 : 0.97) * size * (0.93 + f.orbit * 0.16);
      feetPhase[i] += dt * Math.min(4.5, speed / stride) * Math.PI * 2;
      const a = feetPhase[i] + f.phase;
      const wave = Math.sin(a),
        beat = Math.cos(a);
      const bounce = gait === 1 ? Math.max(0, 0.33 - wave * 0.67) : wave * wave;
      const height = gait === 1 ? 0.244 : gait === 2 ? 0.137 + wave * 0.079 : 0.077;
      const hop = travel * bounce * height;
      const joy = follow ? Math.sin((Math.PI * f.hop) / 0.32) : 0;
      const alarm = f.scatter > 0 || (follow && game.panic < 1.6);
      const breathe = Math.sin(t * (3 + f.orbit) + f.phase * 13);
      // Asynchronous head cocks and one-handed waves when they catch their breath.
      const idle = (1 - travel) * Math.max(0, Math.sin(t * 2.52 + i * 3.29));
      const salute = idle * idle;
      const blinkAt = (t + i * 0.774) % (2.28 + f.orbit * 2.36);
      const blink = Math.max(0.084, Math.min(1, Math.abs(blinkAt - 0.54) * 13));
      const squash = 1 + 0.032 * breathe + travel * (bounce - 0.45) * 0.205 + 0.095 * joy;
      const sideways = (f.vx * Math.cos(yaw) - f.vz * Math.sin(yaw)) / Math.max(speed, 0.8);
      const forward = (f.vx * Math.sin(yaw) + f.vz * Math.cos(yaw)) / Math.max(speed, 0.8);
      const turn = Math.sin(t * 0.92 + i * 7) * 0.37 + 0.62 * sideways + (f.scatter > 0 ? f.scatter * 7 : 0);
      const look = yaw + turn;
      const flight = f.flight ? Math.max(0, (f.flight.t - 0.11) / f.flight.duration) : 0;
      const flip = flight * Math.PI * 2 * (i % 2 ? 1 : -1);
      const sway = (gait === 0 ? 0.273 : 0.14) * wave * travel + salute * (i % 2 ? 0.32 : -0.32);
      const lean = 0.11 * travel * forward - 0.13 * joy - 0.12 * salute;
      // Both shoes stay on the same skeleton as the body during somersaults.
      const center = heights[type] * squash + 0.104 + hop;
      pose.position.set(0, f.y + center * size, 0);
      pose.rotation.set(flip, look, 0, 'YXZ');
      pose.scale.setScalar(size);
      pose.updateMatrix();
      pivot.multiplyMatrices(base, pose.matrix);
      pose.position.set(-sway * 0.127, 0, 0);
      pose.rotation.set(lean, 0, sway, 'XYZ');
      const width = 1 / Math.sqrt(squash);
      pose.scale.set(width, squash, width);
      pose.updateMatrix();
      torso.multiplyMatrices(pivot, pose.matrix);
      place(body, torso, 0, 0, 0, 0.301, heights[type], 0.259, 0, 0, color);
      place(eyes, torso, 0, 0.023, 0.232, 1, blink * (alarm ? 1.18 : 1), 1);
      place(cheeks, torso, 0, 0, 0);
      const spring = 0.23 * Math.sin(a - 0.72) * travel + 0.114 * breathe + 0.14 * salute;
      if (gait === 0) place(stalk, torso, 0, heights[type] - 0.047, 0, 1, 1, 1, -0.23 * travel, spring - 0.16);
      const lift = Math.max(joy, alarm || flying ? 1 : 0);
      const across = sideways * Math.cos(turn) - forward * Math.sin(turn);
      const along = forward * Math.cos(turn) + sideways * Math.sin(turn);
      for (const s of sides) {
        // Swing from the shoulder with a delayed tip. Lift both hands to celebrate.
        const raised = Math.max(lift, s === (i % 2 ? 1 : -1) ? salute : 0);
        const flap =
          raised * (1.83 + 0.33 * Math.sin(t * 22 + i)) + 0.64 + travel * (0.37 * wave * s + 0.41 * bounce);
        place(arms, torso, s * 0.253, -0.021, 0, 0.068, 0.131, 0.068, -0.46 * travel * s * beat, s * flap, color);
        const angle = -s * (0.29 + 0.37 * bounce * travel + 0.27 * lift) - spring * 0.82;
        if (gait === 1) {
          place(ears, torso, s * 0.124, 0.206, 0, 0.079, 0.208, 0.066, -0.22 * travel, angle, color);
          place(inner, torso, s * 0.124, 0.206, 0, 0.042, 0.143, 0.035, -0.22 * travel, angle);
        } else if (gait === 2) {
          place(stems, torso, s * 0.114, 0.185, 0, 1, 1, 1, 0, angle);
          place(
            tips,
            torso,
            s * 0.114 - 0.264 * Math.sin(angle),
            0.185 + 0.264 * Math.cos(angle),
            0,
            0.072,
            0.072,
            0.072,
            0,
            0,
            color,
          );
        }
        const kick = gait === 1 ? bounce : Math.max(0, wave * s);
        // A linear stance sweeps back at ground speed, then the lifted shoe swings forward.
        const contact = (Math.asin(beat) * 2) / Math.PI;
        const strideOffset =
          gait === 1
            ? -0.069 * beat * travel
            : ((-s * (kick > 0 ? beat : contact) * stride) / (4 * size)) * travel;
        const shoeX = s * (0.113 + 0.063 * lift) + across * strideOffset;
        const shoeY = 0.08 - center + hop + kick * travel * 0.103;
        const shoeZ = 0.016 + along * strideOffset + 0.069 * lift;
        shin.set(s * 0.104 - shoeX, -0.13 - shoeY, -shoeZ);
        pose.position.set(shoeX, shoeY, shoeZ).addScaledVector(shin, 0.5);
        pose.scale.set(1, shin.length(), 1);
        pose.quaternion.setFromUnitVectors(up, shin.normalize());
        pose.updateMatrix();
        legs.setMatrixAt(legs.count++, part.multiplyMatrices(pivot, pose.matrix));
        place(
          feet,
          pivot,
          shoeX,
          shoeY,
          shoeZ,
          0.084,
          0.087,
          0.123,
          -0.41 * lift - 0.42 * kick * travel,
          s * lift * 0.3,
        );
      }
      const shadowSize = size / (1 + 0.25 * f.y);
      place(shade, base, 0, 0.017, 0, shadowSize * 0.338, 1, shadowSize * 0.261);
      const marker = f.y + size * (center + heights[type] * squash + 0.445 + 0.042 * Math.sin(i + t * 4));
      if (f.stolen) {
        place(interference, base, 0, marker, 0, 1.25, 1.25, 1.25, 1.03, 0.34 * Math.sin(t * 3 + i));
      } else if (follow || flying) {
        place(glints, base, 0, marker, 0, 0.061, 0.112, 0.061);
      }
    });
    for (const b of batches) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
  };
}

export function captain(scene: T.Object3D, fake = false) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 1.34, 0);
  const coat = fake ? 0xae39fc : 0xffc400,
    edge = fake ? 0x5820b8 : 0xff8900;
  const red = fake ? 0x2ae6e2 : 0xf83138;
  const legs: T.Group[] = [],
    arms: T.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.162, 0.54, 0);
    legs.push(leg);
    rod(leg, black, v(0, 0, 0), v(0, -0.34, 0), 0.083);
    rod(leg, red, v(0, -0.39, 0), v(0, -0.23, 0), 0.117, 0.13);
    ball(leg, red, 0, -0.42, 0.055, 0.132, 0.109, 0.185);
    ball(leg, ink, 0, -0.482, 0.055, 0.135, 0.05, 0.18);
    const arm = group(body, s * 0.29, 0.96, 0);
    arms.push(arm);
    arm.rotation.z = s * 0.28;
    rod(arm, coat, v(0, 0, 0), v(0, -0.36, 0), 0.09, 0.13);
    ball(arm, ink, 0, -0.397, 0, 0.107);
  }
  rod(body, coat, v(0, 0.43, 0), v(0, 1.07, 0), 0.436, 0.217, 24);
  rod(body, edge, v(0, 0.42, 0), v(0, 0.475, 0), 0.44, 0.426, 24);
  ball(body, red, 0, 1.055, 0, 0.356, 0.112, 0.353);
  ball(head, coat, 0, 0, 0, 0.47, 0.445, 0.433, 22);
  ball(head, black, 0, -0.033, 0.238, 0.397, 0.338, 0.24, 22);
  for (const s of [-1, 1]) ball(head, white, s * 0.137, -0.018, 0.459, 0.037, 0.08, 0.021);
  rod(head, coat, v(0, 0.164, 0), v(0, 0.25, 0), 0.621, 0.443, 32);
  ball(head, edge, 0, 0.162, 0, 0.627, 0.043, 0.627, 28);
  ball(head, coat, 0, 0.232, 0, 0.448, 0.28, 0.448, 22);
  rod(head, edge, v(0, 0.47, 0), v(0, 0.559, 0), 0.045);
  const prop = group(head, 0, 0.56, 0);
  for (const s of [-1, 1]) ball(prop, red, s * 0.182, 0, 0, 0.186, 0.033, 0.079);
  ball(prop, white, 0, 0, 0, 0.06);
  // A portable transistor radio with a telescoping aerial.
  box(body, ink, 0, 0.797, -0.307, 0.549, 0.548, 0.285, 0.106);
  box(body, red, 0, 0.807, -0.352, 0.509, 0.477, 0.29, 0.092);
  box(body, white, 0, 0.915, -0.495, 0.382, 0.102, 0.03, 0.015);
  box(body, black, -0.072, 0.918, -0.517, 0.026, 0.102, 0.01);
  for (let i = 0; i < 4; i++) box(body, ink, 0.055, 0.819 - i * 0.05, -0.501, 0.218, 0.027, 0.021);
  ball(body, coat, -0.151, 0.742, -0.506, 0.065, 0.065, 0.027);
  rod(body, ink, v(-0.226, 1, -0.385), v(-0.53, 1.616, -0.435), 0.018);
  ball(body, red, -0.53, 1.616, -0.435, 0.054);
  const shade = shadow(scene, 1);
  const ring = mesh(
    scene,
    new T.RingGeometry(0.694, 0.75, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: fake ? 0xff48f2 : 0xfff7a5 }),
  );
  return (x: number, z: number, angle: number, speed: number, t: number, call: boolean, fling: boolean) => {
    const step = Math.sin(t * 14) * Math.min(1, speed * 0.22);
    root.position.set(x, 0.112 * Math.abs(step), z);
    root.rotation.y = angle;
    body.rotation.x = speed * 0.036 + (fling ? 0.16 * Math.sin(t * 33) : 0);
    head.rotation.x = -0.08 + 0.045 * Math.sin(t * 3);
    head.rotation.z = 0.048 * Math.sin(t * 4);
    prop.rotation.y = t * (call ? 26 : 6);
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = (i ? 1 : -1) * step * 0.75;
      arms[i].rotation.x = call ? -2.19 : fling ? -1.42 + Math.sin(t * 33) * 0.98 : (i ? -1 : 1) * step * 0.65;
    }
    ring.position.set(x, 0.032, z);
    shade.setMatrixAt(0, new T.Matrix4().makeScale(0.54, 1, 0.45).setPosition(x, 0.024, z));
    shade.instanceMatrix.needsUpdate = true;
  };
}
