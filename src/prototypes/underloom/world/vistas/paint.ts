/** How the far world is drawn: every sheet in one texture, light from the low sun, and the same air as everything near. */
import * as T from 'three';
import { air, fogPars as anyFog } from '../../look/air';
import { painted, texture } from '../../look/paint';
import { SUN } from '../../look/sun';
import { members } from '../frame';
import { LAKE, works } from '../land';
import { places } from '../plan/places';
import { CUT, sheetNames } from './brush';
import type { Drawn } from './sketch';

const EDGE = 128;
/** Every sheet, each on its own layer. Waits for the worker to paint them; whatever hasn't come by then it paints itself, one at a time. */
export function* sheetsOf(): Generator<void, { map: T.DataArrayTexture; loads: ((r: T.WebGLRenderer) => void)[] }> {
  const n = sheetNames.length,
    data = new Uint8Array(EDGE * EDGE * 4 * n),
    // The same again at half the size, and at half that, down to one: left to the card's process it takes 80 ms of three pictures.
    small = Array.from({ length: Math.log2(EDGE) }, (_, i) => new Uint8Array((EDGE >> (i + 1)) ** 2 * 4 * n)),
    begun = performance.now();
  for (let k = 0; k < n; k++) {
    while (!painted().includes(sheetNames[k]) && performance.now() - begun < 25e3) yield;
    const im = texture(sheetNames[k]).image as { data?: Uint8Array; width: number; height: number; getContext?: unknown };
    let from = im.data;
    if (!from && im.getContext) from = new Uint8Array((im as unknown as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, im.width, im.height).data.buffer);
    if (!from) continue;
    for (let y = 0; y < EDGE; y++)
      for (let x = 0; x < EDGE; x++) {
        const s = (Math.floor(((y + 0.5) * im.height) / EDGE) * im.width + Math.floor(((x + 0.5) * im.width) / EDGE)) * 4,
          d = ((k * EDGE + y) * EDGE + x) * 4;
        for (let i = 0; i < 4; i++) data[d + i] = from[s + i];
      }
    small.forEach((to, i) => halve(small[i - 1] ?? data, to, EDGE >> i, k));
    yield;
  }
  const t = new T.DataArrayTexture(data, EDGE, EDGE, n);
  t.format = T.RGBAFormat;
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  // Eleven sheets to a picture, and then all the small ones. Whoever doesn't ask for that gets it whole, at the first look.
  const some = Array.from({ length: Math.ceil(n / 11) }, (_, i) => (r: T.WebGLRenderer) => {
    t.generateMipmaps = false;
    t.mipmaps = [t.image, ...small.map(() => t.image)] as never; // only counted
    for (let k = i * 11; k < Math.min(n, (i + 1) * 11); k++) t.addLayerUpdate(k);
    t.needsUpdate = true;
    r.initTexture(t);
  });
  return {
    map: t,
    loads: [
      ...some,
      (r) =>
        small.forEach((list, i) => {
          const from = new T.Data3DTexture(list, EDGE >> (i + 1), EDGE >> (i + 1), n);
          r.copyTextureToTexture(from, t, null, null, 0, i + 1);
          from.dispose();
        }),
    ],
  };
}
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => new T.Color().setRGB(i / 255, 0, 0, T.SRGBColorSpace).r);
/** One sheet, half as large. Colours are mixed as light, as the card would. */
function halve(from: Uint8Array, to: Uint8Array, edge: number, sheet: number) {
  const half = edge / 2,
    a = sheet * edge * edge * 4,
    b = sheet * half * half * 4;
  for (let y = 0; y < half; y++)
    for (let x = 0; x < half; x++) {
      const s = a + (y * 2 * edge + x * 2) * 4,
        d = b + (y * half + x) * 4,
        [q, u, v] = [s + 4, s + edge * 4, s + edge * 4 + 4];
      for (let i = 0; i < 3; i++) {
        const l = (LIGHT[from[s + i]] + LIGHT[from[q + i]] + LIGHT[from[u + i]] + LIGHT[from[v + i]]) / 4;
        to[d + i] = Math.round(255 * (l < 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
      }
      to[d + 3] = (from[s + 3] + from[q + 3] + from[u + 3] + from[v + 3] + 2) >> 2;
    }
}

/** Which rooms are drawn for real: a texel each. */
export function roomList() {
  const t = new T.DataTexture(new Uint8Array(256), 256, 1, T.RedFormat);
  t.needsUpdate = true;
  return t;
}
const gone = /* glsl */ `
  uniform sampler2D uReal;
  // Drawn for real: put aside.
  #define REAL(id) (texelFetch(uReal, ivec2(int(id + .5), 0), 0).r > .5)
`;
/** Rooms with walls that can be in the picture at once. */
export const SHUT = 6;
const wet = /* glsl */ `
  uniform float uWater;
  uniform vec3 uShutLow[${SHUT}], uShutHigh[${SHUT}];
  uniform int uShut;
  // A room with walls is made of its own things. Anything of the outside in there (a Post it is built round, say) would stand in the same place as the room's own, and come and go with the doorways in the picture.
  bool indoors(){
    for(int i = 0; i < uShut; i++) if(all(greaterThan(vWorld, uShutLow[i])) && all(lessThan(vWorld, uShutHigh[i]))) return true;
    return false;
  }
  bool drowned(){ return vWorld.y < uWater && cameraPosition.y > uWater; }
`;

// Only these rooms can cut the lake. Most views have none, a doorway can show several.
export const crossings = new Map(
  Object.entries(places.rooms)
    .filter(([, { at, size }]) => at[1] < LAKE && at[1] + size[1] > LAKE)
    .map(([id, { at, size }]) => [id, new T.Vector4(at[0], at[2], size[0] / 2, size[2] / 2)]),
);

/** Out here, what is near may keep the haze that has gone from the far country (`clearFrom`). */
const fogPars = anyFog
  .replace('vec3 airy(', 'uniform float uClearFrom;\n  float hazy(float d){ return uClearFrom > 0. ? mix(1., uHaze.w, smoothstep(uClearFrom * .4, uClearFrom, d)) : uHaze.w; }\n  vec3 airy(')
  .replace('f = mix(f, g * .95, uHaze.w)', 'f = mix(f, g * .95, hazy(d))')
  .replace('far = mix(far, flat_, uHaze.w)', 'far = mix(far, flat_, hazy(d))');

/** How the gorge fills up with haze: from which height down, how thick, over how many metres. */
export const DEEP = [-70, 0.3, 120] as const;
export function inks(map: T.DataArrayTexture, real: T.DataTexture) {
  const uniforms = {
    ...air,
    uHaze: { value: new T.Vector4(0.4, 0.42, 0.45, 1) },
    uClearFrom: { value: 0 },
    uSheets: { value: map },
    uReal: { value: real },
    uWater: { value: LAKE },
    uReed: { value: false },
    uRooms: { value: [...crossings.values()] },
    uCount: { value: 0 },
    uShutLow: { value: Array.from({ length: SHUT }, () => new T.Vector3()) },
    uShutHigh: { value: Array.from({ length: SHUT }, () => new T.Vector3()) },
    uShut: { value: 0 },
    /** The gorge fills up with haze slowly: the lake is a long way down. */
    uLow: { value: new T.Vector3(...DEEP) },
    uSun: { value: new T.Color() },
    uAmbient: { value: new T.Color() },
    uGround: { value: new T.Color() },
    uFire: { value: new T.Color(1, 0.6, 0.26) },
    uSunAt: { value: new T.Vector3(...SUN).normalize() },
  };
  const solid = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 nrm; attribute vec4 tone; attribute vec4 misc;
      varying vec3 vWorld, vTint, vLit; varying vec2 vUv; varying float vGlow; flat varying float vSheet;
      uniform vec3 uSun, uAmbient, uGround, uFire, uSunAt;
      uniform bool uReed;
      ${gone}
      void main(){
        if(REAL(misc.x)){ gl_Position = vec4(2., 2., 2., 1.); return; }
        vWorld = position;
        vUv = uv;
        vSheet = floor(tone.a * 255. + .5);
        vec3 tint = tone.rgb;
        // From low on the Reed, shade the east bank under the trees.
        // The lint above the mills stays white seen from other regions.
        if(uReed && vSheet == ${sheetNames.indexOf('lint')}. && position.x > 267.){
          float fold = smoothstep(267., 335., position.x) * (1. - smoothstep(440., 555., position.x));
          tint = mix(tint, vec3(.33, .267, .318), fold * .84 * (1. - smoothstep(70., 125., cameraPosition.y)));
        }
        vTint = pow(tint, vec3(2.2));
        vGlow = misc.z / 255.;
        vec3 N = normalize(nrm.xyz);
        // The sun from the side, the sky from above, and what the land and the water throw back.
        float at = dot(N, uSunAt), key = max(max(0., at), -at * misc.w / 255. * .8), open = .5 + .5 * N.y, deep = mix(.6, 1., smoothstep(-150., 10., position.y));
        vec3 lit = mix(uGround * .7, uAmbient, open) * deep * .78 + uSun * key * mix(.7, 1.05, deep);
        lit *= .3 + .7 * nrm.a;
        vLit = lit + uFire * misc.y / 255. * 1.15;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp sampler2DArray;
      varying vec3 vTint, vLit; varying vec2 vUv; varying float vGlow; flat varying float vSheet;
      uniform sampler2DArray uSheets;
      uniform bool uLight;
      ${fogPars}
      ${wet}
      void main(){
        if(drowned() || indoors()) discard;
        vec4 t = texture(uSheets, vec3(vUv, vSheet));
        if(vSheet > ${(CUT - 0.5).toFixed(1)}){
          vec2 px = vUv * ${EDGE}.;
          float lod = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px)))));
          if(vSheet > ${(CUT + 0.5).toFixed(1)}){ if(t.a * (1. + lod * .3) < .5) discard; }
          // Numbers are paint on oak: far off they fade into it and don't break up.
          else if(lod < .05){ if(t.a < .5) discard; }
          else t.rgb = mix(vec3(.055, .042, .03), t.rgb, smoothstep(.2, .6, t.a));
        }
        // Far off a wall is one colour. Every brick of it at a hundred metres is what makes a model of a place.
        // But not a number: the one colour of its sheet is the paint's, and every number on the Posts was a lit window from afar.
        if(!uLight && abs(vSheet - ${CUT}.) > .5) t.rgb = mix(t.rgb, textureLod(uSheets, vec3(vUv, vSheet), 6.).rgb, smoothstep(22., 95., distance(vWorld, cameraPosition)) * .9);
        vec2 where = vec2(vWorld.x + vWorld.z * .8, vWorld.y * .8 + vWorld.x * .3 - vWorld.z * .4);
        float worn = uLight ? .5 : airNoise(where * .13) * .6 + airNoise(where * .41 + 7.) * .4;
        vec3 own = t.rgb * vTint;
        vec3 c = mix(wan(own * (.84 + .32 * worn) * vLit, 0.), own * 1.5, vGlow);
        // A lit window is seen from further off than the wall it is in.
        gl_FragColor = vec4(mix(airy(c), c, vGlow * .45), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const halo = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 way; attribute vec4 tone; attribute vec4 misc;
      varying vec3 vWorld, vTint; varying vec2 vAt; varying float vLit;
      uniform float uTime;
      ${gone}
      void main(){
        if(REAL(misc.x)){ gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 p = position;
        float k = misc.y * .7, slow = uTime * .11 + k;
        p += vec3(sin(slow * 1.3 + k), sin(slow * 1.9 + k * 3.) * .45, cos(slow + k * 2.)) * way.w;
        vWorld = p;
        vec4 v = viewMatrix * vec4(p, 1.);
        // Never less than a few dots across, or lamps far off wink out.
        float r = max(way.z, -v.z * .0045);
        vAt = way.xy;
        vTint = pow(tone.rgb, vec3(2.2));
        vLit = tone.a * (way.z / r) * (.88 + .12 * sin(uTime * 3.1 + k * 9.));
        v.xy += way.xy * r;
        v.xyz *= 1. - min(.02, way.z * .5 / max(1., -v.z));
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTint; varying vec2 vAt; varying float vLit;
      ${fogPars}
      ${wet}
      void main(){
        if(drowned() || indoors()) discard;
        float r = dot(vAt, vAt);
        if(r > 1.) discard;
        float d = distance(vWorld, cameraPosition), f = exp(-d / (uFogRange.y * 1.1));
        // A lamp one could touch has no ball of light round it, and of those far off only some come through.
        float some = .25 + .75 * exp(-d / 70.);
        // From where it is clear, all of them do.
        f *= mix(2., some, uHaze.w) * smoothstep(3., 14., d);
        float k = (1. - r) * (1. - r) * .55 + smoothstep(.07, .02, r) * .9;
        vec3 c = vTint * k * vLit * f;
        gl_FragColor = vec4(c * (1. - .9 * uLens), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const veil = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 way; attribute vec4 tone; attribute vec4 misc;
      varying vec3 vWorld, vTint; varying vec4 vWay; varying float vSolid;
      ${gone}
      void main(){
        if(REAL(misc.x)){ gl_Position = vec4(2., 2., 2., 1.); return; }
        vWorld = position;
        vWay = way;
        vSolid = tone.a;
        vTint = pow(tone.rgb, vec3(2.2));
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTint; varying vec4 vWay; varying float vSolid;
      uniform vec3 uSun, uAmbient, uSunAt;
      ${fogPars}
      ${wet}
      void main(){
        if(drowned() || indoors()) discard;
        // Threads as lines while they can be told apart, then as the haze they add up to.
        float s = vWay.x / vWay.z, w = max(fwidth(s), 1e-4), r = vWay.w / vWay.z, id = floor(s), blur = smoothstep(.25, .8, w);
        float sharp = smoothstep(r * .5 + w * .5, r * .5 - w * .5, abs(fract(s) - .5)) * min(1., r / w + .35);
        float line = mix(sharp, r, blur), tone = mix(airHash(vec2(id, 3.)), .5, blur);
        // Bunches of them, seen from far.
        line *= mix(1., .55 + .9 * airNoise(vec2(vWay.x * .21, 1.)), .7);
        // Lit from whichever side one is on, and brightest against the sun.
        float into = max(0., dot(normalize(vWorld - cameraPosition), uSunAt));
        vec3 lit = uAmbient * .9 + uSun * (.55 + .7 * into * into * into);
        // Close by, one thread as thick as an arm that comes from nowhere is a stripe on the picture.
        float d = distance(vWorld, cameraPosition), hush = smoothstep(14., 60., d) * mix(1., .55, smoothstep(60., 260., d)) * mix(.24, 1., uHaze.w);
        gl_FragColor = vec4(airy(vTint * lit * (.72 + .5 * tone) * .8), clamp(line * vSolid * hush, 0., 1.));
        #include <colorspace_fragment>
      }`,
  });
  // What stands up out of the lake or over it, for its reflection: boxes, low corner and high.
  const big = [
      ...members.filter((m) => m.sort === 'post' || m.id === 'roll' || m.id === 'girt-n').map((m) => [m.min, m.max, 0x3d352d] as const),
      [[-24, -20, -52], [24, 30, 44], 0x9c7c58] as const,
      ...works.filter((w) => w.hi[1] > -70 && w.lo[0] < 110).map((w) => [w.lo, w.hi, 0x8a6a56] as const),
      [[-16, -100, 4], [32, -20, 52], 0x4b5440] as const,
      [[-420, -140, -240], [420, 140, -206], 0xa39678] as const,
    ],
    wide = (v: readonly number[]) => `vec3(${v.map((n) => n.toFixed(1)).join()})`,
    ink = (hex: number) => wide3(new T.Color(hex));
  const lake = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main(){ vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun, uAmbient, uSunAt, uFire;
      uniform vec4 uRooms[${crossings.size}];
      uniform int uCount;
      ${fogPars}
      /** How far along v from o a box is, or -1, and how much of it is in the way: next to nothing at its edges, so that they are soft in the water. */
      vec2 meets(vec3 o, vec3 per, vec3 lo, vec3 hi){
        vec3 a = (lo - o) * per, b = (hi - o) * per, n = min(a, b), f = max(a, b);
        // The Roll is round. Water under its curve is already inside the box and still reflects it.
        float in_ = max(0., max(n.x, max(n.y, n.z))), out_ = min(f.x, min(f.y, f.z));
        return out_ > in_ ? vec2(in_, smoothstep(0., 3. + in_ * .35, out_ - in_)) : vec2(-1., 0.);
      }
      void main(){
        for(int i = 0; i < uCount; i++){
          vec4 box = uRooms[i];
          if(all(lessThan(abs(vWorld.xz - box.xy), box.zw))) discard;
        }
        vec3 to = vWorld - cameraPosition;
        float d = length(to);
        vec3 v = to / d;
        // Hardly any wind down here: long slow swells, and a finer shiver that goes in patches.
        vec2 p = vWorld.xz;
        float slow = uTime * .22, calm_ = smoothstep(.42, .62, airNoise(p * .012 + slow * .06));
        vec2 rip = vec2(airNoise(p * .16 + vec2(slow, 0.)) - airNoise(p * .16 + vec2(1.7, slow)), airNoise(p * vec2(.1, .3) + vec2(slow, 4.)) - airNoise(p * vec2(.1, .3) + vec2(9., -slow)));
        rip *= mix(.012, .05, calm_) * smoothstep(900., 60., d);
        vec3 r = normalize(vec3(v.x + rip.x, abs(v.y) + rip.y * .5 + .002, v.z + rip.x)), per = 1. / (r + step(abs(r), vec3(1e-5)) * 1e-4);
        // The far banks stand in it upside down, low and dark; then the sky.
        vec3 sky = skyTone(r), bank = mix(uAmbient * vec3(.36, .37, .26), sky, .42);
        float edge_ = .1 + .035 * airNoise(vec2(atan(r.x, r.z) * 9., 1.)), high = smoothstep(edge_ - .02, edge_ + .02, r.y);
        vec3 c = mix(bank, sky, high);
        float near = 1e5;
        // Only along the water. Looking down into it there is water: a box in it there was a grey slab with torn edges, standing in the lake.
        float along = smoothstep(.42, .1, -v.y);
        if(along > 0.){
          ${big.map(([lo, hi, t]) => `{ vec2 t = meets(vWorld, per, ${wide(lo)}, ${wide(hi)}); if(t.x >= 0. && t.x < near){ near = mix(near, t.x, step(.5, t.y)); c = mix(c, mix(${ink(t)} * (uAmbient + uSun * .25), sky, min(.72, t.x / 520.)), t.y * along); } }`).join(' ')}
        }
        float f = .1 + .9 * pow(1. - max(0., -v.y), 3.);
        vec3 deep = mix(vec3(.02, .036, .032), vec3(.05, .075, .058), airNoise(p * .03));
        c = mix(deep, c, f);
        // Close by it has a painted skin like the water in the rooms: flecks as big as a hand, darker where the wind is.
        float by = smoothstep(90., 12., d);
        if(by > 0.){
          vec2 fleck = floor(p * 5.) / 5.;
          float wave = airNoise(fleck * vec2(.55, .9) + vec2(slow * .8, slow)) * .65 + airNoise(fleck * vec2(1.5, 2.6) - slow) * .35;
          c *= 1. - by * (.34 * smoothstep(.44, .56, wave) - .1);
        }
        // The sun, broken up.
        float s = max(0., dot(r, uSunAt));
        c += uSun * (pow(s, 90.) * .9 + pow(s, 12.) * .07) * (.5 + calm_);
        // Lamps of a street that has been under it for years, two by two, smeared towards whoever looks.
        vec2 dir = normalize(v.xz + 1e-4), at = p + dir * min(24., 5. / max(.05, -v.y)) + rip * 60., cell = vec2(34., 24.), id = floor(at / cell), mid = (id + .5) * cell;
        float lamp = 0.;
        for(int i = 0; i < 2; i++){
          vec2 e = at - (id + vec2(i == 0 ? .38 : .62, .5)) * cell, q = vec2(dot(e, vec2(-dir.y, dir.x)), dot(e, dir) * (.25 + .6 * -v.y));
          float l = dot(q, q);
          lamp += exp(-l * 1.3) * .9 + exp(-l * .06) * .22;
        }
        lamp *= step(-86., mid.x) * step(mid.x, 82.) * step(-150., mid.y) * step(mid.y, 60.) * step(.2, airHash(id + 60.)) * (.7 + .3 * airHash(id + 9.));
        c += vec3(.95, .78, .4) * lamp * smoothstep(.02, .3, -v.y);
        // A line of light where it meets something at a slant.
        c += uSkyLow * smoothstep(.93, .99, airNoise(vec2(p.x * .05, p.y * .7 + slow))) * calm_ * .16;
        gl_FragColor = vec4(airy(c), 1.);
        #include <colorspace_fragment>
      }`,
  });
  return { solid, halo, veil, lake, uniforms };
}

const wide3 = (c: T.Color) => `vec3(${c.toArray().map((n) => n.toFixed(3)).join()})`;

/** Hand the arrays to the card. */
export function* meshes(b: Drawn, ink: ReturnType<typeof inks>) {
  const group = new T.Group(),
    parts: T.BufferGeometry[] = [];
  const put = (material: T.Material, index: Uint32Array, attributes: Record<string, [T.TypedArray, number, boolean]>, order: number) => {
    const g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(index, 1));
    for (const [name, [data, size, share]] of Object.entries(attributes)) g.setAttribute(name, new T.BufferAttribute(data, size, share));
    const o = new T.Mesh(g, material);
    // It is all round the hero, always.
    o.frustumCulled = false;
    o.renderOrder = order;
    o.matrixAutoUpdate = false;
    group.add(o);
    parts.push(g);
  };
  const loads: T.Mesh[] = [],
    sections: ((eye: T.Frustum) => void)[] = [];
  for (const { index, low, high, bounds, ...own } of b.pieces) {
    yield;
    const g = new T.BufferGeometry(),
      first = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(index, 1));
    for (const [name, data, size, norm] of [['position', own.pos, 3, false], ['uv', own.uvs, 2, false], ['nrm', own.nrm, 4, true], ['tone', own.tone, 4, true], ['misc', own.misc, 4, false]] as const) {
      const list = new T.BufferAttribute(data, size, norm);
      g.setAttribute(name, list);
      first.setAttribute(name, name === 'position' ? list : new T.BufferAttribute(data.slice(0, 3 * size), size, norm));
    }
    // One triangle of it: the card takes a list to itself only when something is drawn with it, and where they all stand is a third of the whole.
    first.setDrawRange(0, 3);
    loads.push(new T.Mesh(first, ink.solid));
    g.boundingBox = new T.Box3(new T.Vector3(...low), new T.Vector3(...high));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
    // One index buffer, in its original order. Join neighbouring stretches that are in sight.
    // An extra draw costs more than a few hidden faces, so only split across a substantial gap.
    const o = new T.Mesh(g, bounds.length ? [ink.solid] : ink.solid);
    if (bounds.length) {
      const box = new T.Box3(), step = 512 * 3;
      g.addGroup(0, index.length);
      sections.push((eye) => {
        g.clearGroups();
        let start = -1, end = 0;
        for (let i = 0, at = 0; i < bounds.length; i += 6, at += step) {
          box.min.fromArray(bounds, i);
          box.max.fromArray(bounds, i + 3);
          if (!eye.intersectsBox(box)) continue;
          if (start === -1) start = at;
          else if (at - end >= step * 6) {
            g.addGroup(start, end - start);
            start = at;
          }
          end = Math.min(index.length, at + step);
        }
        if (start !== -1) g.addGroup(start, end - start);
      });
    }
    o.matrixAutoUpdate = false;
    group.add(o);
    parts.push(g, first);
  }
  // The lake, and the river as far as it can be seen.
  const water = new Float32Array([-190, LAKE, 420, 190, LAKE, 420, 190, LAKE, -226, -190, LAKE, -226, -420, LAKE, 2400, 420, LAKE, 2400, 420, LAKE, 420, -420, LAKE, 420]);
  put(ink.lake, new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]), { position: [water, 3, false] }, 0);
  for (const [p, m, order] of [[b.veil, ink.veil, 1], [b.halo, ink.halo, 2]] as const) put(m, p.index, { position: [p.pos, 3, false], way: [p.way, 4, false], tone: [p.tone, 4, true], misc: [p.misc, 4, false] }, order);
  return { group, parts, loads, frame: (eye: T.Frustum) => sections.forEach((show) => show(eye)) };
}
