import * as THREE from 'three';
import { material } from './glsl';
import { centre, clamp, ground } from './mountain';

/** Eight flags down the first slope, one to each side in turn. Only out for the guided first run. */
export interface Flag { x: number; s: number; side: -1 | 1; toe: boolean; got: boolean }
export const RUN_END = 300;

export function createFlags(scene: THREE.Scene, shadowScene: THREE.Scene) {
  const pole = new THREE.CylinderGeometry(0.028, 0.034, 2.3, 8);
  pole.translate(0, 1.0, 0);
  const cloth = new THREE.PlaneGeometry(0.95, 0.62, 14, 4);
  cloth.translate(0.475, 1.80, 0);
  const vertex = `uniform float uCloth; out vec3 vP, vN; out vec2 vUv;
    void main() { vec3 p = position, n = normal;
      if (uCloth > 0.5) { p.y = 1.80 + (p.y - 1.80) * (1.0 - uv.x * 0.72); float a = uv.x * 6.5 - uTime * 6.0; p.z += sin(a) * 0.085 * uv.x; n = normalize(vec3(-cos(a) * 0.5 * uv.x, 0.0, 1.0)); }
      vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * n; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const fragment = `uniform float uCloth, uGlow1; uniform vec3 uTone; in vec3 vP, vN; in vec2 vUv;
    void main() { vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
      vec3 c = uCloth > 0.5 ? mix(uTone, vec3(0.80, 0.72, 0.55), step(vUv.x, 0.12)) : vec3(0.10, 0.07, 0.05);
      float vis = farShadow(vP + N * 0.05, 0.002, 1.5);
      outColor = vec4(c * (uSunCol * vis * (sat(dot(N, uSun)) + 0.6 * uCloth * sat(-dot(N, uSun))) + ambient(N) * 1.15 + uSunCol * uGlow1 * uCloth), 1.0); }`;
  const make = (cloth1: number, tone: number[]) =>
    material({ side: THREE.DoubleSide, vertex, fragment, uniforms: { uCloth: { value: cloth1 }, uTone: { value: new THREE.Vector3(...(tone as [number, number, number])) }, uGlow1: { value: 0 } } });
  const wood = make(0, [0, 0, 0]);
  const depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const toeTone = [0.012, 0.250, 0.235];
  const heelTone = [0.780, 0.175, 0.022];
  const list: (Flag & { group: THREE.Group; ghost: THREE.Group; mat: THREE.ShaderMaterial; up: number })[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = make(1, heelTone) as THREE.ShaderMaterial;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(pole, wood), new THREE.Mesh(cloth, mat));
    const ghost = new THREE.Group();
    ghost.add(new THREE.Mesh(pole, depth), new THREE.Mesh(cloth, depth));
    group.visible = ghost.visible = false;
    scene.add(group);
    shadowScene.add(ghost);
    list.push({ x: 0, s: 46 + i * 32, side: 1, toe: false, got: false, group, ghost, mat, up: 1 });
  }
  let shown = false;
  return {
    list: list as readonly Flag[],
    /** Put the flags out, heel side first. */
    set(on: boolean, regular = true) {
      shown = on;
      list.forEach((f, i) => {
        f.toe = i % 2 === 1;
        f.side = f.toe === regular ? 1 : -1;
        f.x = centre(f.s) + f.side * 4.4;
        f.got = false;
        f.up = 1;
        (f.mat.uniforms.uTone.value as THREE.Vector3).fromArray(f.toe ? toeTone : heelTone);
        f.group.position.set(f.x, ground(f.x, f.s) - 0.1, -f.s);
        f.group.rotation.y = f.side > 0 ? 0 : Math.PI;
        f.group.scale.setScalar(1);
        f.ghost.position.copy(f.group.position);
        f.ghost.rotation.copy(f.group.rotation);
        f.group.visible = f.ghost.visible = on;
      });
    },
    /** The next flag stands tall and bright. Ones behind you settle down. */
    update(dt: number, next: number, time: number) {
      if (!shown) return;
      list.forEach((f, i) => {
        const want = i === next ? 1.5 : i < next ? 0.8 : 1.05;
        f.up += (want - f.up) * Math.min(1, dt * 5);
        f.group.scale.setScalar(f.up);
        f.ghost.scale.setScalar(f.up);
        f.mat.uniforms.uGlow1.value = i === next ? 0.22 + 0.14 * Math.sin(time * 5) : f.got ? 0.1 : 0;
      });
    },
    dispose() {
      pole.dispose();
      cloth.dispose();
      wood.dispose();
      depth.dispose();
      for (const f of list) f.mat.dispose();
    },
  };
}
export type Flags = ReturnType<typeof createFlags>;
/** Close enough to count as reaching a flag. */
export const reached = (f: Flag, x: number) => clamp(Math.abs(x - f.x) / 3.4) < 1;
