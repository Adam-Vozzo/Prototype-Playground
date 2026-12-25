/** What the Beat does to the air beyond the rail: it goes dark, and whatever is falling falls past. */
import * as T from 'three';
import { half } from '../../../areas/selvage/hull';
import { air, calm as still, dimAir } from '../../../look/air';
import type { Room } from '../../types';

/** Call it every step with how much of it there should be, and how hard the Beat is. */
export function haze(r: Room) {
  const g = new T.InstancedBufferGeometry(),
    n = 110,
    at = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const z = -46 + r.rand() * 90,
      side = i % 2 ? 1 : -1;
    // Nearest ones just past the gunwale, thinning out to the wires.
    const at0 = r.p(side * (half(z) + 3 + r.rand() ** 2 * 26), 0, z);
    at.set([at0.x, r.rand(), at0.z, 0.7 + r.rand() * 0.7], i * 4);
  }
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = n;
  const uniforms = { uTime: air.uTime, uFog: air.uFog, uFogRange: air.uFogRange, level: { value: 0 }, pace: { value: still ? 0.35 : 1.5 } };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aAt; uniform float uTime, pace; uniform vec2 uFogRange; varying vec3 p;
        void main(){
          float fall = fract(aAt.y + uTime * pace * aAt.w * .5), len = 5. + aAt.w * 7.;
          vec3 at = vec3(aAt.x, 34. - fall * 88. + position.y * len, aAt.z);
          vec2 to = normalize(cameraPosition.xz - at.xz);
          at.xz += vec2(to.y, -to.x) * position.x * .1 * aAt.w;
          p = vec3(position.xy, exp(-distance(at, cameraPosition) / uFogRange.y * 1.4));
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float level; uniform vec3 uFog; varying vec3 p;
        void main(){
          gl_FragColor = vec4(uFog * 1.9 + .1, level * p.z * smoothstep(
            1., .5, abs(p.x)
          ) * smoothstep(0., .12, p.y) * (1. - p.y));
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.name = 'falling';
  r.m.group.add(mesh);
  let dark = 0;
  return (dt: number, want: number, force: number) => {
    if (dark < 0.001 && !want) return;
    dark += (want - dark) * (1 - Math.exp(-dt * 0.9));
    if (dark < 0.001) dark = 0;
    dimAir(0.62 * dark);
    uniforms.level.value = Math.max(0, dark - 0.45) * (0.8 + force * 2);
    mesh.visible = uniforms.level.value > 0.01;
  };
}
