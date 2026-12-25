import * as T from 'three';
import type { Palette } from '../game/types';
import { air, nearAir, skyPars } from './air';

/**
 * Painted dome that follows the camera: a wash that starts from the fog at the horizon, then clouds laid over it in
 * three flat values.
 */
export function makeSky() {
  const u = { ...air, uCloud: { value: new T.Color() }, uShade: { value: new T.Color() }, uTurn: { value: 0 } };
  const mesh = new T.Mesh(
    new T.SphereGeometry(400, 32, 16),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      depthFunc: T.LessEqualDepth,
      vertexShader: /* glsl */ `
        varying vec3 d;
        void main(){
          d = position;
          vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
          gl_Position = vec4(p.xy, p.w * .99999, p.w); // as far away as anything can be, and drawn last
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 d;
        uniform vec3 uCloud, uShade;
        uniform float uTurn;
        ${skyPars}
        float wash(vec2 p){
          return airNoise(p) * .52 + airNoise(p * 2.13 + 7.7) * .27 + airNoise(p * 4.6 + 3.1) * .14 + airNoise(p * 11.) * .07;
        }
        // A step with a dragged, dry-brush edge.
        float dab(float at, float k, float soft){ return smoothstep(at - soft, at + soft, k); }
        void main(){
          vec3 v = normalize(d);
          vec3 c = skyTone(v);
          float y = max(0., v.y);
          if(v.y > 0.){
            // Clouds lie on a ceiling, so they crowd together towards the horizon. The wind has pulled them long.
            vec2 q = mat2(.88, -.47, .47, .88) * v.xz / (y + .2);
            vec2 p = vec2(q.x * .55, q.y * 1.5) + vec2(uTime * .009, uTime * .0021) + uTurn;
            vec2 bend = vec2(airNoise(p * .9 + 4.), airNoise(p * .9 + 19.)) - .5;
            float k = wash(p * 1.15 + bend * 1.5);
            float grain = (airNoise(q * 26.) - .5) * .05;
            float rise = smoothstep(.03, .22, y);
            float body = dab(.5, k + grain, .05), high = dab(.6, k + grain * 1.4, .035);
            float belly = dab(.56, wash(p * 1.15 + bend * 1.5 + vec2(.05, -.13)) + grain, .06);
            c = mix(c, mix(c, uCloud, .34), body * rise);
            c = mix(c, uCloud, high * rise * .5);
            c = mix(c, uShade, (1. - body) * dab(.36, 1. - k, .02) * rise * .2);
            c = mix(c, mix(c, uShade, .55), body * (1. - belly) * rise * .35);
            // One long bank low down, a different height at every quarter.
            float bank = airNoise(vec2(q.x * .35 + 40., y * 9. + bend.x)) * smoothstep(.02, .09, y) * smoothstep(.34, .12, y);
            c = mix(c, uCloud, dab(.56, bank, .05) * .3);
          }
          float s = max(0., dot(v, uSunDir));
          c += uSunGlow * (pow(s, 24.) * .1 + pow(s, 260.) * .3);
          gl_FragColor = vec4(beaten(drained(misted(c, v, 400.)), v, 400.), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 50;
  mesh.name = 'sky';
  return {
    mesh,
    /** `weather` false: keep the clouds where they are and only colour them. */
    set(p: Palette, weather = true) {
      u.uCloud.value.setHex(p.cloud);
      u.uShade.value.setHex(p.skyTop).lerp(new T.Color(p.skyLow), 0.25);
      // Each place gets its own piece of weather.
      if (weather) u.uTurn.value = (p.skyTop % 97) * 0.37;
    },
    update(camera: T.Camera) {
      mesh.position.copy(camera.position);
      nearAir(camera.position);
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
