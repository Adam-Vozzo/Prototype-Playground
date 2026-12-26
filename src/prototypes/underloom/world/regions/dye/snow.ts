/** Snow that never lands: flakes that come down a shaft, slow as the warm gets under them, go from white to rose, and are gone. One draw. */
import * as T from 'three';
import { air, calm, fogPars } from '../../../look/air';
import type { P3, Room } from '../../types';

export function snow(r: Room, at: P3, o: { wide: number; top: number; low: number; n?: number; hot?: number }) {
  const n = o.n ?? 700,
    seed = new Float32Array(n * 3),
    pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Even over the round of it, and a little thicker in the middle.
    const a = i * 2.39996,
      q = Math.pow((i + 0.5) / n, 0.62) * o.wide;
    pos.set([Math.cos(a) * q, 0, Math.sin(a) * q], i * 3);
    seed.set([(i * 0.61803) % 1, (i * 0.4142) % 1, (i * 0.7321) % 1], i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new T.BufferAttribute(seed, 3));
  const mesh = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { ...air, box: { value: new T.Vector3(o.top, o.low, calm ? 0.012 : 0.045) }, hot: { value: new T.Color(o.hot ?? 0xff8a70) } },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 seed; uniform vec3 box; uniform float uTime; varying vec3 vWorld; varying float vLow;
        void main(){
          float t = fract(seed.x + uTime * box.z * (.7 + .6 * seed.y));
          // Slower and slower: it is being held up.
          float y = mix(box.x, box.y, 1. - pow(1. - t, 1.7));
          vec3 p = position; float w = uTime * (.3 + .3 * seed.z) + seed.y * 40.;
          p.xz *= .75 + .45 * t; p.x += sin(w) * .5; p.z += cos(w * .8) * .5; p.y = y;
          vec4 q = modelMatrix * vec4(p, 1.); vWorld = q.xyz; vLow = t;
          vec4 v = viewMatrix * q; gl_Position = projectionMatrix * v;
          gl_PointSize = clamp((26. + 26. * seed.z) / -v.z * (1. - .5 * t), 1., 9.);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 hot; varying float vLow;
        ${fogPars}
        void main(){
          if(vLow > .97) discard;
          gl_FragColor = vec4(airy(mix(vec3(1.), hot, smoothstep(.45, .95, vLow))), 1. - smoothstep(.82, .97, vLow));
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.position.copy(r.p(...at));
  mesh.frustumCulled = false;
  mesh.name = 'snow';
  r.m.group.add(mesh);
  return mesh;
}
