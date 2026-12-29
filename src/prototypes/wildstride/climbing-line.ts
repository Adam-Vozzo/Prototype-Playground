import * as T from 'three';
import { Batch, type Point } from './mesh.ts';

const { PI, sin, cos } = Math;
const ease = T.MathUtils.smoothstep;

// Turn the laid cord and forged bow through the same section, varying the
// radius along the bend. The clipped end of the hook keeps a crisp bevel.
function cord(batch: Batch, path: Point[], radii: number[], colour: number, closed = false) {
  const n = path.length;
  const loops = path.map(([x, y, z], i) => {
    const a = path[i ? i - 1 : closed ? n - 1 : i];
    const b = path[i + 1] ?? (closed ? path[0] : path[i]);
    const r = radii[i] ?? radii[0];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return Array.from({ length: 7 }, (_, j): Point => {
      const v = (j * 2 * PI) / 7;
      return [x - r * sin(angle) * cos(v), y + r * cos(angle) * cos(v), z + r * sin(v)];
    });
  });
  for (let i = 1; i < n; i++) batch.join(loops[i - 1], loops[i], colour);
  if (closed) batch.join(loops[n - 1], loops[0], colour);
  else {
    batch.cap(loops[0], colour, false);
    batch.cap(loops[n - 1], colour, true);
  }
}

function climbingLine() {
  const g = new Batch(true);
  // A compressed, uneven bundle bound at the top. The outer salt-blue
  // strand, dark inner return and ochre lashing read through the fog.
  for (let i = 0; i < 3; i++) {
    const r = 0.144 - i * 0.038;
    const loop = Array.from({ length: 24 }, (_, j): Point => {
      const t = (j * PI) / 12;
      return [r * sin(t) * (1 - 0.13 * cos(t)), (r + 0.03) * cos(t) - 0.054, 0.014 * sin(2 * t) - 0.012 * i];
    });
    cord(g, loop, [0.024], [0x2873a8, 0x55c4e2, 0x195887][i], true);
  }
  cord(
    g,
    [
      [-0.07, 0.044, -0.04],
      [-0.12, -0.028, -0.05],
      [-0.129, -0.102, -0.051],
      [-0.155, -0.17, -0.034],
    ],
    [0.018],
    0x66cce4,
  );
  g.beam([-0.146, -0.147, -0.04], [-0.165, -0.187, -0.03], 0.023, 0.021, 0xe19941);
  g.beam([-0.061, 0.082, -0.01], [0.061, 0.082, -0.01], 0.065, 0.065, 0x56392d, 8);
  for (let i = -2; i <= 2; i++) {
    g.beam(
      [0.024 * i - 0.01, 0.08, -0.01],
      [0.024 * i + 0.01, 0.08, -0.01],
      0.069,
      0.069,
      i % 2 ? 0xc67c34 : 0xf6b559,
      8,
    );
  }
  const bow: Point[] = [
    [0, 0.087, -0.044],
    [0.011, 0.154, -0.042],
    [0.026, 0.205, -0.037],
    [0.053, 0.24, -0.033],
    [0.095, 0.256, -0.032],
    [0.132, 0.243, -0.035],
    [0.158, 0.21, -0.038],
    [0.159, 0.174, -0.042],
    [0.133, 0.142, -0.047],
  ];
  cord(g, bow, [0.025, 0.024, 0.023, 0.024, 0.025, 0.024, 0.02, 0.014, 0.003], 0xffbe55);
  g.beam([0, 0.105, -0.007], [0, 0.105, -0.091], 0.053, 0.041, 0xd18334, 6);
  g.beam([0, 0.105, -0.091], [0, 0.105, -0.099], 0.024, 0.019, 0xffe391, 5);
  const item = g.finish();
  item.name = 'Climbing line';
  item.receiveShadow = false;
  const flash = new Batch();
  for (let i = 0; i < 4; i++) {
    const a = PI * i * 0.5;
    flash.tri(
      [-0.018 * sin(a), 0.018 * cos(a), 0],
      [0.018 * sin(a), -0.018 * cos(a), 0],
      [0.058 * cos(a), 0.085 * sin(a), 0],
      0xfff4cb,
    );
  }
  const glint = flash.finish(true);
  glint.material.color.setScalar(2);
  glint.position.set(0.091, 0.271, -0.06);
  item.add(glint);
  return { item, glint };
}

export function makeLine(root: T.Group, pack: T.Mesh, elbow: T.Mesh) {
  const { item, glint } = climbingLine();
  const hand = new T.Vector3(),
    anchor = new T.Vector3();
  const worn = new T.Quaternion().setFromEuler(new T.Euler(0.04, PI - 0.12, -0.14));
  const frame = new T.Quaternion(),
    torso = new T.Quaternion();
  root.add(item);

  return (equipped: boolean, t: number, picks: boolean) => {
    item.visible = equipped;
    if (!equipped) return;
    const flight = ease(t, 1.15, 1.87);
    const clip = t ? ease(t, 1.56, 1.92) : 1;
    anchor.set(0.13, -0.022, picks ? 0.389 : 0.262);
    root.worldToLocal(pack.localToWorld(anchor));
    root.getWorldQuaternion(frame).invert().multiply(pack.getWorldQuaternion(torso)).multiply(worn);
    glint.visible = t > 0.94 && t < 1.19;
    if (glint.visible) {
      glint.rotation.z = (t - 1.04) * 2.4;
      glint.scale.setScalar(sin((PI * (t - 0.94)) / 0.25));
    }
    if (clip === 1) {
      item.position.copy(anchor);
      item.quaternion.copy(frame);
      return;
    }
    // Settle into the glove from the ropewright's side, then follow the
    // actual gauntlet socket until the lashing meets the pack's brass pin.
    hand.set(0, -0.338, -0.012);
    root.worldToLocal(elbow.localToWorld(hand));
    const offer = 1 - ease(t, 0, 0.4);
    item.quaternion.setFromEuler(
      new T.Euler(0.08, -0.77 - 1.91 * flight, -0.19 + 0.23 * ease(t, 0.3, 1.04) + 0.35 * sin(PI * flight), 'YXZ'),
    );
    item.position.set(0, -0.08, -0.047).applyQuaternion(item.quaternion).add(hand);
    item.position.z -= 0.56 * offer;
    item.position.y -= 0.28 * offer;
    item.position.x += 0.1 * sin(PI * flight);
    item.position.lerp(anchor, clip);
    item.quaternion.slerp(frame, clip);
  };
}
