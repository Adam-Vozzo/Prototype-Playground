import * as T from 'three';
import type { Palette } from '../game/types';
import { air, nearAir, skyPars } from './air';

/**
 * The sky over the whole valley: one late afternoon, the sun low in the south-west (look/sun.ts), and clouds combed into even rows
 * like carded wool. They lie across the Warp, as weft would, and have not moved for eleven generations. Every palette is this same sky
 * through the haze of its own place. Only the Crown has weather (`outside`), and there the clouds are loose and go by.
 * Land is not painted here: the haze is plain from +4 degrees down, and world/land.ts fades into it.
 */
export function makeSky() {
  const u = { ...air, uCloud: { value: new T.Color() }, uShade: { value: new T.Color() }, uTurn: { value: 0 }, uLoose: { value: 0 }, uBlind: { value: 0 } };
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
        uniform float uTurn, uLoose, uBlind;
        ${skyPars}
        float wash(vec2 p){
          return airNoise(p) * .52 + airNoise(p * 2.13 + 7.7) * .27 + airNoise(p * 4.6 + 3.1) * .14 + airNoise(p * 11.) * .07;
        }
        // A step with a dragged, dry-brush edge.
        float dab(float at, float k, float soft){ return smoothstep(at - soft, at + soft, k); }
        /** Rolls of carded wool side by side, lit low from the south-west. s: how near the sun this is, 0..1. */
        vec3 combed(vec3 c, vec3 v, float s){
          float y = v.y;
          vec2 q = v.xz / (y + .16);
          // Long, slow bends, so the rows are even without being ruled.
          q.y += (airNoise(vec2(q.x * .32, q.y * .22) + 3.) - .5) * .34 + (airNoise(vec2(q.x * 1.3 + 9., q.y * .7)) - .5) * .09;
          float at = q.y * 2.35, row = floor(at), f = fract(at) - .5, who = airHash(vec2(row, 7.));
          // Every roll is a different thickness, thins along its length, and here and there one is missing.
          float along = airNoise(vec2(q.x * .55 + who * 40., row * 3.1)), full = .24 + .13 * along + .05 * who;
          full *= smoothstep(.12, .34, along + (who - .5) * .2);
          // The teeth of the comb: fine fibres lying along the roll, dragged a little aslant.
          float fibre = airNoise(vec2(q.x * 1.1 + f * 2.2, at * 13.)) * .6 + airNoise(vec2(q.x * 3. + f * 4., at * 31.)) * .4;
          float wide = smoothstep(.03, .15, y); // far rows run together
          float edge = full + (fibre - .5) * .24, body = smoothstep(edge + .07, edge - .1, abs(f)) * wide;
          // Round: the side towards the sun is cream, the far one keeps the sky's own colour, and the seam between two is dark.
          float turn = f / max(full, .05), light = smoothstep(-.9, .75, turn + (fibre - .5) * .9);
          vec3 lit = mix(uCloud, uSunGlow, .25 + .35 * s) * (1. + .12 * s), dim = mix(mix(uFogHigh, uSkyLow, .36), uCloud, .16) * .97;
          vec3 wool = mix(dim, lit, light * (.72 + .28 * fibre));
          c = mix(c, wool, body * (.62 + .26 * smoothstep(.15, .55, y)));
          // A few long hairs that came loose and lie across the gaps.
          float hair = smoothstep(.76, .82, airNoise(vec2(q.x * .7 + q.y * 1.4, q.y * 22. + q.x * 3.))) * (1. - body) * wide;
          return mix(c, uCloud, hair * .2);
        }
        /** The Crown's: a ceiling of loose cloud in flat values, pulled long by the wind. */
        vec3 loose(vec3 c, vec3 v){
          float y = v.y, rise = smoothstep(.03, .22, y);
          vec2 q = mat2(.88, -.47, .47, .88) * v.xz / (y + .2);
          vec2 p = vec2(q.x * .55, q.y * 1.5) + vec2(uTime * .009, uTime * .0021) + uTurn;
          vec2 bend = vec2(airNoise(p * .9 + 4.), airNoise(p * .9 + 19.)) - .5;
          float k = wash(p * 1.15 + bend * 1.5), grain = (airNoise(q * 26.) - .5) * .05;
          float body = dab(.5, k + grain, .05), high = dab(.6, k + grain * 1.4, .035);
          float belly = dab(.56, wash(p * 1.15 + bend * 1.5 + vec2(.05, -.13)) + grain, .06);
          c = mix(c, mix(c, uCloud, .34), body * rise);
          c = mix(c, uCloud, high * rise * .5);
          c = mix(c, uShade, (1. - body) * dab(.36, 1. - k, .02) * rise * .2);
          c = mix(c, mix(c, uShade, .55), body * (1. - belly) * rise * .35);
          // One long bank low down, a different height at every quarter.
          float bank = airNoise(vec2(q.x * .35 + 40., y * 9. + bend.x)) * smoothstep(.02, .09, y) * smoothstep(.34, .12, y);
          c = mix(c, uCloud, dab(.56, bank, .05) * .3);
          return mix(c, uCloud * 1.5, uBolt * (.25 + .6 * body) * rise);
        }
        void main(){
          vec3 v = normalize(d), c = skyTone(v);
          float s = max(0., dot(v, uSunDir));
          // The sun itself, in the haze: a soft pale coin, not a flare.
          vec3 sun = uSunGlow * (pow(s, 24.) * .12 + pow(s, 220.) * .3) + mix(uCloud, uSunGlow, .4) * smoothstep(.99955, .99978, s) * .5;
          c += sun * (1. - uLoose * .7);
          if(v.y > .02){
            vec3 stopped = uLoose < 1. ? combed(c, v, s * s * s) : c;
            c = uLoose > 0. ? mix(stopped, loose(c, v), uLoose) : stopped;
          }
          c = misted(c, v, 400.);
          // In the thick of it there is neither cloud nor sun, nor the haze of a place further on.
          if(uBlind > 0.) c = mix(c, skyTone(v), uBlind);
          gl_FragColor = vec4(beaten(drained(c), v, 400.), 1.);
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
      u.uLoose.value = p.outside ? 1 : 0;
      u.uBlind.value = p.blind ?? 0;
      u.uCloud.value.setHex(p.cloud);
      u.uShade.value.setHex(p.skyTop).lerp(new T.Color(p.skyLow), 0.25);
      // Each place with weather gets its own piece of it.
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
