import * as T from 'three';
import type { Palette } from '../game/types';
import { air, nearAir, skyPars } from './air';

/**
 * Painted dome that follows the camera. Below the Crown there is no sky: it is the inside of the mill hall, its piers, tall windows
 * and roof lights where they really are (docs/underloom/world.md §3), so faint that they are more a height than a wall. Outside it
 * is a wash that starts from the fog at the horizon, then clouds laid over it in three flat values.
 */
export function makeSky() {
  const u = { ...air, uCloud: { value: new T.Color() }, uShade: { value: new T.Color() }, uTurn: { value: 0 }, uOut: { value: 0 } };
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
        uniform float uTurn, uOut;
        ${skyPars}
        float wash(vec2 p){
          return airNoise(p) * .52 + airNoise(p * 2.13 + 7.7) * .27 + airNoise(p * 4.6 + 3.1) * .14 + airNoise(p * 11.) * .07;
        }
        // A step with a dragged, dry-brush edge.
        float dab(float at, float k, float soft){ return smoothstep(at - soft, at + soft, k); }
        // Inside of a box 560 by 400 by 550 m with a loom in it, seen from wherever we are.
        const vec3 hallLow = vec3(-280., -250., -268.), hallHigh = vec3(280., 268., 236.);
        vec3 hall(vec3 v, vec3 c){
          vec3 per = 1. / (v + step(abs(v), vec3(1e-5)) * 1e-4),
            far = max((hallLow - cameraPosition) * per, (hallHigh - cameraPosition) * per);
          float t = min(far.x, min(far.y, far.z));
          vec3 at = cameraPosition + v * t;
          float haze = exp(-t / 330.);
          if(v.y > 0. && t == far.y){
            // Roof: trusses across, and between every other pair a strip of glass with panes gone.
            float x = abs(fract(at.x / 26.) - .5), z = at.z / 18., k = airHash(vec2(floor(at.x / 26.), floor(z)));
            float truss = smoothstep(.055, .03, abs(fract(z) - .5)), glass = smoothstep(.2, .17, x) * step(.34, k);
            c = mix(c, uCloud, glass * (.2 + .5 * k) * (1. - truss) * haze);
            c = mix(c, uShade, max(truss * .5, smoothstep(.43, .47, x) * .6) * haze);
            return c;
          }
          if(t == far.y) return c;
          float u = (t == far.x ? at.z : at.x) / 28., pier = abs(fract(u) - .5), bay = floor(u), grain = (airNoise(at.zx * .3 + at.y * .21) - .5) * .05;
          // Courses every forty metres; between them, in each bay, one tall window. Most are dirty, some are boarded up.
          float r = (at.y + 250.) / 43., row = floor(r), h = fract(r), who = airHash(vec2(bay + 40., row * 7. + (t == far.x ? step(0., v.x) : 2. + step(0., v.z))));
          float top = .8 - pow(pier / .2, 2.4) * .16, open = smoothstep(.2, .185, pier + grain) * smoothstep(.2, .215, h) * smoothstep(top, top - .015, h) * step(.2, who);
          float bars = max(smoothstep(.012, .006, abs(pier - .066)), smoothstep(.012, .007, abs(fract(h * 7.) - .5) / 7.));
          float up = clamp((at.y + 110.) / 330., 0., 1.);
          c = mix(c, uShade, smoothstep(.33, .37, pier + grain) * .3 * haze);
          c = mix(c, uShade, smoothstep(.035, .02, abs(h - .05)) * .34 * haze);
          c = mix(c, uCloud, open * (1. - bars * .7) * (.16 + who * .42) * (.3 + .7 * up) * haze);
          return c;
        }
        void main(){
          vec3 v = normalize(d);
          vec3 c = skyTone(v);
          float y = max(0., v.y);
          if(uOut < 1.){
            vec3 in_ = hall(v, c);
            // Light comes down from the roof in long soft panels, and not straight.
            float a = atan(v.x, v.z), lean = a + v.y * .16;
            float fall = airNoise(vec2(lean * 5.2 + 3., 1.)) * .6 + airNoise(vec2(lean * 17., 7.)) * .28 + airNoise(vec2(lean * 46., 3.)) * .12;
            in_ = mix(in_, uCloud, smoothstep(.5, .78, fall) * smoothstep(-.12, .5, v.y) * smoothstep(1., .8, v.y) * .24);
            c = mix(in_, c, uOut);
          }
          if(v.y > 0. && uOut > 0.){
            vec3 inside = c;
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
            c = mix(inside, c, uOut);
          }
          float s = max(0., dot(v, uSunDir));
          c += uSunGlow * (pow(s, 24.) * .1 + pow(s, 260.) * .3) * uOut;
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
      u.uOut.value = p.outside ? 1 : 0;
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
