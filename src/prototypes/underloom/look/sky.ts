import * as T from 'three';
import type { Palette } from '../game/types';
import { hall, hole, WATER } from '../world/frame';
import { air, nearAir, skyPars } from './air';

const v3 = (p: readonly number[]) => `vec3(${p.map((n) => n.toFixed(1)).join()})`;

/**
 * Painted dome that follows the camera. Below the Crown there is no sky: it is the inside of the mill hall at its true place
 * (world/frame.ts has the numbers), so every room sees the same walls, the same hole in the roof with the light coming down from it,
 * and under everything the black water with the lamps of the drowned street. Only the haze between hides them. Outside, for a
 * palette that says `outside`, it is a wash that starts from the fog at the horizon, then clouds laid over it in three flat values.
 */
export function makeSky() {
  const u = { ...air, uCloud: { value: new T.Color() }, uShade: { value: new T.Color() }, uTurn: { value: 0 }, uOut: { value: 0 }, uWater: { value: WATER }, uHaze: { value: 240 } };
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
        uniform float uTurn, uOut, uWater, uHaze;
        const vec3 hallLow = ${v3(hall.min)}, hallHigh = ${v3(hall.max)};
        const vec4 hole_ = vec4(${[...hole.x, ...hole.z].map((n) => n.toFixed(1)).join()});
        ${skyPars}
        float wash(vec2 p){
          return airNoise(p) * .52 + airNoise(p * 2.13 + 7.7) * .27 + airNoise(p * 4.6 + 3.1) * .14 + airNoise(p * 11.) * .07;
        }
        // A step with a dragged, dry-brush edge.
        float dab(float at, float k, float soft){ return smoothstep(at - soft, at + soft, k); }
        /** One wall of the hall: brick piers every 24 m, a string course every 43, a tall window in each bay. Times the haze's own tone. */
        vec3 brick(vec3 c, vec2 q, float id){
          float f = fract(q.x / 24.) - .5, p = abs(f), bay = floor(q.x / 24.), r = q.y / 43., row = floor(r), h = fract(r), who = airHash(vec2(bay + 40., row * 7. + id));
          float rag = (airNoise(q * .55) - .5) * .04, soot = airNoise(vec2(q.x * .35, q.y * .035 + id * 9.));
          float k = .56 + soot * .2 + (airNoise(q * .11) - .5) * .16;
          k = mix(k, .84 + soot * .1, smoothstep(.35, .37, p + rag));                       // the pier stands out and takes the light
          k *= 1. - .42 * smoothstep(.35, .33, abs(f + rag * .5 + .02)) * smoothstep(-.27, -.33, f); // and throws a shadow to one side
          k = mix(k, .95, smoothstep(.022, .014, abs(h - .06)));
          k *= 1. - .4 * smoothstep(.03, .012, abs(h - .015));
          float top = .84 - pow(min(1., p / .19), 2.4) * .13, in_ = smoothstep(.2, .19, p + rag * .3) * smoothstep(.2, .21, h) * smoothstep(top, top - .01, h);
          k *= 1. - .3 * smoothstep(.24, .2, p) * smoothstep(.17, .2, h) * smoothstep(top + .04, top, h);
          float bars = max(smoothstep(.022, .012, abs(p - .068)), smoothstep(.02, .01, abs(fract(h * 9.) - .5) / 9.)), pane = airHash(floor(vec2(f * 14.7, h * 9. + .5)) + vec2(bay * 5., row * 11. + id));
          vec3 wall = c * k, day = mix(c * 1.1, uCloud, .5 + .5 * who) * (.62 + .5 * who);
          return mix(wall, mix(c * .4, day, step(.22, who) * step(.14, pane) * (1. - bars * .75)), in_);
        }
        /** The inside of the mill hall along v from where we are: walls, roof, the hole in it, the water in the pit. World metres. */
        vec3 hall(vec3 v, vec3 c){
          vec3 per = 1. / (v + step(abs(v), vec3(1e-5)) * 1e-4), low = hallLow;
          bool wet = cameraPosition.y > uWater;
          if(wet) low.y = uWater;
          vec3 far = max((low - cameraPosition) * per, (hallHigh - cameraPosition) * per);
          float t = min(far.x, min(far.y, far.z)), haze = exp(-t / uHaze);
          vec3 at = cameraPosition + v * t;
          if(t == far.y && v.y > 0.){
            // Roof: a truss every 18 m running east to west, purlins across them, strips of glass with panes gone.
            float z = at.z / 18., tz = abs(fract(z) - .5) * 18., x = at.x / 34., xx = abs(fract(x) - .5), k = airHash(floor(vec2(x, z)) + 3.);
            float beam = max(smoothstep(1.5, 1., tz), smoothstep(.03, .02, abs(xx - .3)) * .7), glass = smoothstep(.17, .16, xx) * step(.3, k);
            vec3 roof = c * (.5 + .16 * airNoise(at.xz * .2));
            roof = mix(roof, mix(c, uCloud, .4 + .6 * k), glass);
            roof = mix(roof, c * .34, beam);
            // The hole. Ragged, with the ends of the trusses standing out into it.
            float side = min(at.x - hole_.x, hole_.y - at.x), in_ = min(side, min(at.z - hole_.z, hole_.w - at.z));
            float torn = airNoise(at.xz * .09) * 16. + airNoise(at.xz * .45) * 5. - 7., open = smoothstep(0., 1.2, in_ - torn);
            float ends = smoothstep(1.4, .9, tz + airNoise(at.xz * .7) * .5) * step(side, 9. + airHash(vec2(floor(z), step(-57., at.x))) * 30.);
            vec2 q = at.xz * .021 + vec2(uTime * .012, uTime * .003);
            vec3 day = mix(uCloud, vec3(1.), .3) * (.9 + .3 * dab(.5, wash(q + (airNoise(q * 2.) - .5)), .07));
            float glare = exp(-max(0., -in_) / 26.) * .5;
            roof = mix(roof, uCloud, glare);
            return mix(mix(c, roof, haze), mix(day, c * .4, ends * .85), open * exp(-t / (uHaze * 5.)));
          }
          if(t == far.y){
            if(!wet) return c;
            // Black water. It holds the walls upside down, drawn out long, and the lamps of a street that has been under it for years.
            float a = atan(v.x, v.z), drawn = airNoise(vec2(a * 26., 2.)) * .6 + airNoise(vec2(a * 71., 5.)) * .4;
            float ripple = airNoise(vec2(at.x * .16 + uTime * .13, at.z * .16)) - .5, low_ = smoothstep(-.75, -.06, v.y);
            vec3 sea = mix(uLowTone * .22, c * .42, low_ * low_ * .6);
            sea = mix(sea, uCloud * .8, dab(.6, drawn + ripple * .3, .1) * low_ * .4);
            vec2 to = normalize(v.xz + 1e-4), p = at.xz + to * min(24., 7. / max(.05, -v.y) * .7) + ripple * 3., cell = vec2(34., 24.), id = floor(p / cell);
            vec3 lamps = vec3(0.);
            for(int i = 0; i < 2; i++){
              vec2 e = p - (id + vec2(i == 0 ? .38 : .62, .5)) * cell;
              // Smeared towards whoever looks.
              vec2 s = vec2(dot(e, vec2(-to.y, to.x)), dot(e, to) * (.25 + .6 * -v.y));
              float l = dot(s, s);
              lamps += vec3(.95, .81, .42) * (exp(-l * 1.6) * .9 + exp(-l * .05) * .26);
            }
            vec2 mid = (id + .5) * cell;
            lamps *= step(-90., mid.x) * step(mid.x, 82.) * step(-92., mid.y) * step(mid.y, 152.) * step(.2, airHash(id + 60.)) * (.7 + .3 * airHash(id + 9.));
            return mix(c, sea, exp(-t / (uHaze * 2.4))) + lamps * exp(-t / (uHaze * 2.2));
          }
          bool ew = t == far.x;
          vec3 wall = brick(c, vec2(ew ? at.z : at.x, at.y + 252.), ew ? step(0., v.x) : 2. + step(0., v.z));
          // Wet to a man's height above the water, and darker the nearer to it.
          wall *= .62 + .38 * smoothstep(0., 90., at.y - uWater);
          return mix(c, wall, haze);
        }
        /** Daylight falling aslant from the hole: how much of it lies along v. Exact for a leaning shaft, so it has no steps in it. */
        float slant(vec3 v, float end){
          const vec2 lean = vec2(-.3, -.34);
          vec2 o = cameraPosition.xz + lean * (hallHigh.y - cameraPosition.y) * -1., w = v.xz + lean * v.y;
          // Straightened: the shaft stands upright in (o, w).
          vec2 per = 1. / (w + step(abs(w), vec2(1e-5)) * 1e-4), a = (hole_.xz - o) * per, b = (hole_.yw - o) * per, n = min(a, b), f = max(a, b);
          float in_ = max(0., max(n.x, n.y)), out_ = min(end, min(f.x, f.y));
          if(out_ <= in_) return 0.;
          float m = (in_ + out_) * .5;
          vec2 p = o + w * m;
          float y = cameraPosition.y + v.y * m, streak = .55 + .9 * airNoise(p * .07 + 5.) * (.5 + airNoise(p * .23));
          return (1. - exp(-(out_ - in_) / 130.)) * streak * exp(-in_ / (uHaze * 1.6)) * smoothstep(-150., 180., y);
        }
        void main(){
          vec3 v = normalize(d);
          vec3 c = skyTone(v);
          float y = max(0., v.y);
          if(uOut < 1.){
            vec3 in_ = hall(v, c);
            in_ = mix(in_, uCloud, slant(v, 420.) * .5);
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
            c = mix(c, uCloud * 1.5, uBolt * (.25 + .6 * body) * rise);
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
      u.uHaze.value = Math.min(320, Math.max(120, p.fogFar * 2.2));
      u.uCloud.value.setHex(p.cloud);
      u.uShade.value.setHex(p.skyTop).lerp(new T.Color(p.skyLow), 0.25);
      // Each place gets its own piece of weather.
      if (weather) u.uTurn.value = (p.skyTop % 97) * 0.37;
    },
    /** Height of the water in the pit. */
    water(y: number) {
      u.uWater.value = y;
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
