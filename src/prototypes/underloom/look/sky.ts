import * as T from 'three';
import type { Palette } from '../game/types';
import { air } from './materials';

/** Painted dome that follows the camera. The horizon is exactly the fog colour. */
export function makeSky() {
  const u = {
    ...air,
    uTop: { value: new T.Color() },
    uLow: { value: new T.Color() },
    uCloud: { value: new T.Color() },
    uSun: { value: new T.Color() },
    uSunDir: { value: new T.Vector3(0, 1, 0) },
  };
  const mesh = new T.Mesh(
    new T.SphereGeometry(400, 32, 20),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        varying vec3 d;
        uniform vec3 uFog, uTop, uLow, uCloud, uSun, uSunDir;
        uniform float uTime, uBeat, uLens;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec3 v = normalize(d);
          float y = max(0., v.y);
          vec3 c = mix(uFog, uLow, smoothstep(0., .12, y));
          c = mix(c, uTop, smoothstep(.08, .75, y));
          vec2 p = v.xz / (y + .22) * 1.4 + uTime * .006;
          float k = n(p * 1.6) * .5 + n(p * 3.7) * .3 + n(p * 9.) * .2;
          c = mix(c, uCloud, smoothstep(.42, .75, k) * smoothstep(.05, .4, y) * .55);
          c += uSun * pow(max(0., dot(v, uSunDir)), 60.) * .25;
          float l = dot(c, vec3(.3, .59, .11));
          c = mix(c, vec3(l) * vec3(.55, .78, .86) * .7, uLens * .8);
          c *= 1. - uBeat * .5;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    set(p: Palette) {
      u.uTop.value.setHex(p.skyTop);
      u.uLow.value.setHex(p.skyLow);
      u.uCloud.value.setHex(p.cloud);
      u.uSun.value.setHex(p.sun);
      u.uSunDir.value.fromArray(p.sunDir).normalize();
    },
    update(camera: T.Camera) {
      mesh.position.copy(camera.position);
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
