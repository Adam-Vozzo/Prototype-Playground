import * as T from 'three';
import { Batch } from './mesh.ts';

import type { FieldAction } from './field-actions.ts';

type Reach = (index: number, x: number, y: number, z: number, blend: number) => void;
const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;

function optics() {
  const g = new Batch(true);
  g.beam([0, 0, 0.11], [0, 0, -0.25], 0.044, 0.069, 0x52322c, 10);
  g.beam([0, 0, -0.223], [0, 0, -0.308], 0.074, 0.078, 0xf7b455, 10);
  g.beam([0, 0, -0.305], [0, 0, -0.313], 0.058, 0.054, 0x57889a, 10);
  for (const z of [0.081, -0.038, -0.154]) {
    const r = 0.057 - z * 0.071;
    g.beam([0, 0, z], [0, 0, z - 0.022], r, r, 0xbd8540, 10);
  }
  const tube = g.finish();
  tube.name = 'Spyglass';
  return tube;
}

function shears(side: number) {
  const g = new Batch(true);
  const metal = side > 0 ? 0xc7cdd2 : 0x828496;
  // Spring handles cross behind the pin. The flat cutting faces slide
  // past each other while the backs retain a blunt, dark ridge.
  const x = 0.008 * side;
  g.beam([x, 0, 0], [x, -side * 0.033, 0.152], 0.019, 0.016, 0x453334);
  g.beam([x, -side * 0.026, 0.109], [x, -side * 0.03, 0.146], 0.027, 0.028, 0xc78033);
  g.tri([x, 0, 0], [x, 0.047 * side, -0.048], [x, 0.004 * side, -0.235], metal);
  g.tri([x, 0.047 * side, -0.048], [x, 0.004 * side, -0.235], [x * 2, 0.021 * side, -0.053], 0x765a4b);
  g.beam([0, 0, 0], [side * 0.026, 0, 0], 0.026, 0.021, 0xffc15a);
  const blade = g.finish();
  blade.name = 'Fleece shears';
  return blade;
}

export function fieldHands(root: T.Group, left: T.Mesh, right: T.Mesh, eyes: T.Mesh, reach: Reach) {
  const scope = optics(),
    blades = [-1, 1].map(shears);
  const cord = new T.Mesh(
    new T.CylinderGeometry(0.015, 0.016, 1, 7),
    new T.MeshLambertMaterial({ color: 0x58bad6 }),
  );
  cord.name = 'Working braid';
  root.add(scope, ...blades, cord);
  const eye = new T.Vector3(),
    sight = new T.Quaternion(),
    grip = new T.Vector3(),
    other = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const socket = (hand: T.Mesh, v: T.Vector3) => root.worldToLocal(hand.localToWorld(v.set(0, -0.336, -0.018)));
  return (action: FieldAction | undefined, phase: number, progress: number, blend: number) => {
    scope.visible = action === 'scope';
    cord.visible = action === 'braid' || action === 'haul';
    for (const blade of blades) blade.visible = action === 'shear';
    if (!action) return;
    const pull = smoothstep(phase, 0, 0.55) - smoothstep(phase, 0.55, 1);
    const theta = phase * PI * 2;
    const high = sin(progress * PI);
    switch (action) {
      case 'shear':
        reach(1, 0.205 - 0.2 * pull, 0.87 - 0.19 * pull, -0.36 - 0.094 * pull, blend);
        reach(0, -0.216, 0.966 - 0.07 * pull, -0.495, blend);
        socket(right, grip);
        for (let i = 0; i < 2; i++) {
          blades[i].position.copy(grip);
          blades[i].position.z -= 0.089;
          blades[i].rotation.set(-0.16 + (i ? 1 : -1) * (0.36 - 0.39 * pull), 0.16 - 0.24 * pull, 0.09);
        }
        break;
      case 'greet':
        reach(1, 0.448 + 0.101 * sin(2 * PI * progress), 1.21 + 0.47 * high, -0.419, blend);
        reach(0, -0.223, 1.019, -0.295, blend);
        break;
      case 'scope': {
        // Follow the turning head and breathing shoulders. When raised,
        // the eyecup sits against the right eye and both hands follow the tube.
        root.worldToLocal(eyes.localToWorld(eye.set(0.088, 0, 0)));
        root.getWorldQuaternion(sight).invert().multiply(eyes.getWorldQuaternion(scope.quaternion));
        scope.quaternion.identity().slerp(sight, blend);
        grip.set(0, 0, -0.139).applyQuaternion(sight).add(eye);
        other.set(-0.039, -0.068, -0.12).applyQuaternion(sight).add(grip);
        reach(1, grip.x + 0.018, grip.y - 0.018, grip.z, blend);
        reach(0, other.x, other.y, other.z, blend);
        // Follow the palm through the lift, then settle the last few
        // millimetres against the eyecup once the arm is in position.
        scope.position.copy(socket(right, other)).lerp(grip, smoothstep(blend, 0.97, 1));
        break;
      }
      case 'scout':
        reach(1, 0.19, 1.786, -0.378, blend);
        reach(0, -0.304, 0.962, -0.159, blend);
        break;
      case 'raise':
        reach(1, 0.165, 1.17 + 0.56 * pull, -0.516, blend);
        reach(0, -0.172, 1.482 - 0.45 * pull, -0.538, blend);
        break;
      case 'turn':
        reach(1, 0.158 + 0.13 * cos(theta), 1.032 + 0.172 * sin(theta), -0.601, blend);
        reach(0, -0.271, 1.174, -0.542, blend);
        break;
      case 'dip':
        reach(1, 0.163, 1.104 - 0.416 * pull, -0.533 - 0.128 * pull, blend);
        reach(0, -0.224, 0.986 - 0.071 * pull, -0.382, blend);
        break;
      case 'braid':
      case 'haul': {
        const braid = action === 'braid';
        const side = braid ? 0.36 - 0.254 * pull : 0.13;
        const draw = braid ? 0.135 * sin(theta) : 0.218 * sin(theta);
        reach(1, side, 1.092 + draw, -0.493 + 0.098 * cos(theta), blend);
        reach(0, -side, 1.117 - draw, -0.481 - 0.098 * cos(theta), blend);
        socket(right, grip);
        socket(left, other);
        cord.position.lerpVectors(grip, other, 0.5);
        cord.scale.y = other.sub(grip).length();
        cord.quaternion.setFromUnitVectors(up, other.normalize());
        break;
      }
    }
  };
}
