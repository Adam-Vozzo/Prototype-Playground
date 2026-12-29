import * as T from 'three';
import { center, districts, finish, hasIntake, height, randomSource, track, walls } from './course';

const { sin, cos } = Math;
const { smoothstep } = T.MathUtils;

// Local coordinates, tint and coverage. A shallow crown of silk folds up
// around a dangling seed. The outer ends thin out against the sky.
type Tip = [number, number, number, number, number];
const silk: Tip[] = [];
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  const r = 0.46 + 0.07 * sin(3 * a);
  silk.push(
    [0, -0.14, 0, 0.84, 0.96],
    [0.34 * cos(a - 0.53), 0.12, 0.34 * sin(a - 0.53), 1, 0.74],
    [r * cos(a), 0.26 + 0.09 * cos(3 * a), r * sin(a), 1.25, 0.12],
  );
}
silk.push([-0.06, -0.1, 0, 0.77, 1], [0.06, -0.1, 0, 0.77, 1], [0.09, -0.56, 0, 0.39, 0.87]);

// Two curved halves meet along a lighter central vein.
const blade: Tip[] = [];
const base: Tip = [-0.39, 0, 0, 0.65, 1],
  tip: Tip = [0.5, -0.09, 0, 1.13, 1];
const vein: Tip = [-0.04, 0.052, 0, 1.08, 1];
for (const side of [-1, 1]) {
  const back: Tip = [-0.21, 0.07, side * 0.16, 0.69, 1];
  const edge: Tip = [0.12, 0.105, side * 0.15, 0.91, 1];
  blade.push(base, back, vein, vein, back, edge, vein, edge, tip);
}
blade.push([-0.54, -0.04, 0, 0.44, 1], [-0.37, 0, -0.02, 0.58, 1], [-0.37, 0, 0.02, 0.58, 1]);

export function breeze(scene: T.Scene, seed: number) {
  const random = randomSource(seed ^ 0x713e);
  const flights: {
    x: number;
    y: number;
    d: number;
    phase: number;
    offset: number;
    period: number;
    size: number;
    leaf: boolean;
    color: T.Color;
  }[] = [];

  // Place pockets of moving air in world space. The same paths are there
  // when the runner looks back or returns to a checkpoint.
  function pocket(at: number, span: number, lateral: number, count: number, tree = false) {
    for (let i = 0; i < count; i++) {
      const leaf = tree && i === 0;
      // The leaf starts at the crown, then sails out to its right.
      const d = at + (random() - 0.5) * (leaf ? 2.4 : span) + (leaf ? 0.9 : 0);
      const roof = track(d);
      const color = leaf ? (random() < 0.6 ? 0x99b73c : 0xdac360) : 0xfff5d5;
      flights.push({
        x: center(roof, d) + lateral + (random() - 0.5) * 2.1 + (leaf && lateral > 0 ? 2.5 : 0),
        y: height(roof, d) + (leaf ? 2.36 : 0.78 + random() ** 1.4 * 2.71),
        d,
        phase: random() * 2 * Math.PI,
        offset: random(),
        period: leaf ? 9 + random() * 7 : 7 + random() * 5,
        size: leaf ? 0.083 + random() * 0.044 : 0.019 + random() * 0.029,
        leaf,
        color: new T.Color(color),
      });
    }
  }
  for (const side of [-1, 1]) {
    if (hasIntake) {
      pocket(4.4, 8.6, side * 3.93, 18, true);
      pocket(11.4, 5, side * 5.1, 9, side === 1);
      pocket(30.5, 6, side * 6.4, 11, true);
    } else pocket(0, 4, side * 4.21, 12);
    pocket(finish - 9, 9, side * 9.2, 14, true);
  }
  if (hasIntake) pocket(57, 10, -2.6, 22);
  for (const { kind, start, side } of districts) {
    const s = track(start + 1);
    if (kind === 'arcade') {
      pocket(start + 6, 8, -side * 6.8, 15, true);
      pocket(start + 19, 8, -3.9, 19);
    } else if (kind === 'atrium') {
      pocket(s.end + 13.5, 10, -2.1, 24);
    } else if (kind === 'roofs') {
      const ledge = track(s.end + 5);
      pocket((ledge.start + ledge.end) / 2, ledge.end - ledge.start, side * 5.2, 22, true);
    }
  }
  for (const wall of walls) pocket(wall.end + 7, 9, -wall.side * 7.2, 18, true);

  // One transparent pass for both shapes. Reuse the same buffers and only
  // upload the occupied prefix. Nothing here needs a texture or shadow pass.
  const capacity = flights.reduce((n, f) => n + (f.leaf ? blade : silk).length, 0);
  const buffer = (n: number) =>
    new T.BufferAttribute(new Float32Array(capacity * n), n).setUsage(T.DynamicDrawUsage);
  const vertices = buffer(3),
    normals = buffer(3),
    colors = buffer(4);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('color', colors);
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    // Sunlight passes through both sides of the silk. In the shade its
    // fine ends nearly disappear, while the solid parts keep their colour.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace(
        '#include <opaque_fragment>',
        `diffuseColor.a *= mix(diffuseColor.a, 1., smoothstep(0., .45, reflectedLight.directDiffuse.g));
        #include <opaque_fragment>`,
      );
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  scene.add(mesh);

  const point = new T.Vector3(),
    local = new T.Vector3(),
    turn = new T.Euler();
  const rotation = new T.Matrix4();
  return (time: number, position: T.Vector3) => {
    let n = 0;
    for (const f of flights) {
      if (Math.abs(f.d + position.z) > 27) continue;
      const { leaf, phase, color } = f;
      const age = ((time / f.period + f.offset) % 1) * (leaf ? 2.1 : 1);
      if (age >= 1) continue;
      // Wind follows the tapes. A travelling gust carries neighbouring
      // seeds together while a heavier leaf slips sideways on each roll.
      const gust = 1.22 * time - 0.19 * f.d;
      const sway = phase + time * (leaf ? 3.7 : 1.61) * (0.76 + 0.024 * f.period);
      const drift = (age - 0.5) * (leaf ? 4.4 : 5.1) + 0.16 * sin(gust);
      point.set(
        f.x + drift + (leaf ? 0.3 : 0.076) * sin(sway),
        f.y + (0.5 - age) * (leaf ? 4 : 0.42) + 0.13 * cos(gust) + 0.11 * sin(sway * 0.83),
        -f.d - 0.24 * drift + (leaf ? 0.28 : 0.14) * cos(sway),
      );
      // Fade before fine fibres become single, flickering pixels.
      const distance = point.distanceTo(position),
        far = Math.min(24, f.size * 400);
      const fade = smoothstep(distance, 1.2, 3.2) * (1 - smoothstep(distance, far * 0.47, far));
      if (!fade) continue;
      const alpha = fade * smoothstep(age, 0, 0.17) * (1 - smoothstep(age, 0.74, 1));
      turn.set(
        (leaf ? 1.06 : 0.32) * sin(sway),
        phase + time * (leaf ? 1.83 : 0.57),
        (leaf ? 0.73 : 0.27) * cos(sway * 0.78),
        'YXZ',
      );
      rotation.makeRotationFromEuler(turn);
      for (const [x, y, z, light, coverage] of leaf ? blade : silk) {
        local.set(x, y, z).applyMatrix4(rotation).multiplyScalar(f.size).add(point);
        vertices.setXYZ(n, local.x, local.y, local.z);
        local.set(0.41 * x, 1, leaf ? -1.96 * z : 0.45 * z).applyMatrix4(rotation);
        normals.setXYZ(n, local.x, local.y, local.z);
        colors.setXYZW(n++, color.r * light, color.g * light, color.b * light, coverage * alpha);
      }
    }
    mesh.visible = n > 0;
    geometry.setDrawRange(0, n);
    if (n)
      for (const attr of [vertices, normals, colors]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, n * attr.itemSize);
        attr.needsUpdate = true;
      }
  };
}
