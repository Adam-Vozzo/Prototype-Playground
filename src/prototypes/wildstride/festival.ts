import * as T from 'three';
import { ground, rng, daySeconds } from './geography';
import { districts, stations, has } from './roads';
import type { State } from './roam';

const { smoothstep } = T.MathUtils;
const { cos, sin, PI } = Math;

// A little brass cage around six translucent panels. The gold core, painted
// paper and low-frequency halo share the same seeded wind and rise curve.
export function lanternNight(s: State, blur: T.Texture) {
  const root = new T.Group();
  root.name = 'The night of returning lights';
  const random = rng(s.seed ^ 0x7853e);
  const anchors = [[-10, -32], [0, 99], ...districts.map((g) => stations[g])] as const;
  const launchers = anchors.map(([x, z]) => new T.Vector3(x, ground(x, z), z));
  const count = 108;
  const batch = (geometry: T.BufferGeometry, color: number, glow = false) => {
    const mat = new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
      transparent: glow,
      depthWrite: !glow,
      blending: glow ? T.AdditiveBlending : T.NormalBlending,
      map: glow ? blur : null,
    });
    const inst = new T.InstancedMesh(geometry, mat, count);
    inst.frustumCulled = false;
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(inst);
    return inst;
  };
  const paper = batch(
    new T.LatheGeometry(
      [
        [0.11, -0.22],
        [0.18, -0.13],
        [0.2, 0.08],
        [0.16, 0.21],
        [0.08, 0.25],
        [0.006, 0.25],
      ].map(([x, y]) => new T.Vector2(x, y)),
      8,
    ),
    0xffffff,
  );
  const trim = batch(new T.CylinderGeometry(0.132, 0.115, 0.052, 8).translate(0, -0.222, 0), 0x713a2a);
  const flame = batch(new T.CylinderGeometry(0.185, 0.17, 0.082, 8).translate(0, -0.062, 0), 0xffed97);
  const aura = batch(new T.PlaneGeometry(1.84, 1.84), 0xff8424, true);
  const paths = Array.from({ length: count }, (_, i) => {
    const home = i < 36 ? 0 : 1 + (i % 4);
    const a = random() * 2 * PI;
    const d = 3 + random() * 10;
    const at = launchers[home],
      x = at.x + d * cos(a),
      z = at.z + d * sin(a);
    const origin = new T.Vector3(x, Math.max(ground(x, z) + 0.71, at.y + 1.2), z);
    const tint = [0xff993d, 0xffcc60, 0xff7350, 0xffe2a4][i % 4];
    paper.setColorAt(i, new T.Color(tint));
    return { origin, size: 0.68 + 0.71 * random(), phase: random(), yaw: a, t: random() * 3 + 14 };
  });
  const drift = new T.Object3D();
  return {
    root,
    update(camera: T.Camera, reduced: boolean) {
      root.visible = false;
      if (!has(s, 'festival')) return;
      const age = s.time - s.roads!.celebrated;
      const dusk = ((s.time + 84) % daySeconds) - daySeconds * 0.48;
      const elapsed = age < 58 ? age : dusk;
      if (elapsed < 0 || elapsed > 85) return;
      root.visible = true;
      for (const [i, path] of paths.entries()) {
        const { origin, size, phase, yaw, t } = path;
        const u = reduced ? 0.42 + phase * 0.43 : ((elapsed + phase * t) % t) / t;
        const launch =
          smoothstep(elapsed, phase * 5, phase * 5 + 1.7) *
          (1 - smoothstep(elapsed, age < 58 ? 44 : 69, age < 58 ? 58 : 85));
        const scale = size * launch * smoothstep(u, 0, 0.12) * (1 - smoothstep(u, 0.7, 1));
        const f = reduced ? 0 : s.time;
        drift.position.copy(origin);
        drift.position.x += u * 4 + sin(f * 0.68 + yaw) * 0.22;
        drift.position.z += u * 2 + 0.4 * cos(f * 0.33 + yaw);
        drift.position.y += u * 15 + u * u * 5 + 0.12 * sin(f * 2 + yaw);
        drift.scale.setScalar(scale);
        drift.rotation.set(0.1 * sin(f * 0.72 + yaw), yaw + f * 0.1, 0.091 * cos(f + yaw));
        drift.updateMatrix();
        for (const m of [paper, trim, flame]) m.setMatrixAt(i, drift.matrix);
        drift.quaternion.copy(camera.quaternion);
        drift.scale.multiplyScalar(1 + 0.09 * sin(f * 6 + yaw));
        drift.updateMatrix();
        aura.setMatrixAt(i, drift.matrix);
      }
      for (const m of [paper, trim, flame, aura]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
