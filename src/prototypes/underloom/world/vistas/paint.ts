/** How the far world is drawn: every sheet in one texture, light worked out from the hole in the roof, and the same air as everything near. Three draw calls. */
import * as T from 'three';
import { air, fogPars } from '../../look/air';
import { painted, texture } from '../../look/paint';
import { WATER } from '../frame';
import { CUT, sheetNames, type Brush } from './brush';

const EDGE = 128;
/** Every sheet, each on its own layer. Waits for the worker to paint them; whatever hasn't come by then it paints itself, one at a time. */
export function* sheetsOf(): Generator<void, T.DataArrayTexture> {
  const n = sheetNames.length,
    data = new Uint8Array(EDGE * EDGE * 4 * n),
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
  return t;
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
const wet = /* glsl */ `
  uniform float uWater;
  bool drowned(){ return vWorld.y < uWater && cameraPosition.y > uWater; }
`;

export function inks(map: T.DataArrayTexture, real: T.DataTexture) {
  const uniforms = {
    ...air,
    uSheets: { value: map },
    uReal: { value: real },
    uWater: { value: WATER },
    /** The hall fills up with dark slowly: the bottom is a long way down. */
    uLow: { value: new T.Vector3(-60, 0.55, 150) },
    uSun: { value: new T.Color() },
    uAmbient: { value: new T.Color() },
    uGround: { value: new T.Color() },
    uFire: { value: new T.Color(1, 0.6, 0.26) },
    /** Middle of the hole in the roof, where the daylight comes from. */
    uHole: { value: new T.Vector3(-57, 230, -51) },
  };
  const solid = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec4 nrm; attribute vec4 tone; attribute vec4 misc;
      varying vec3 vWorld, vTint, vLit; varying vec2 vUv; varying float vGlow; flat varying float vSheet;
      uniform vec3 uSun, uAmbient, uGround, uFire, uHole;
      ${gone}
      void main(){
        if(REAL(misc.x)){ gl_Position = vec4(2., 2., 2., 1.); return; }
        vWorld = position;
        vUv = uv;
        vSheet = floor(tone.a * 255. + .5);
        vTint = pow(tone.rgb, vec3(2.2));
        vGlow = misc.z / 255.;
        vec3 N = normalize(nrm.xyz), to = uHole - position;
        float far = length(to), face = dot(N, to / far);
        // What falls through the hole, what it leaves in the air, and what comes back up from below.
        float key = max(0., face) * 1.5 / (1. + far * far / 52000.);
        float open = .5 + .5 * N.y, deep = mix(.42, 1., smoothstep(-190., 40., position.y));
        vec3 lit = mix(uGround * .62, uAmbient, open) * deep * .82 + uSun * key * .78;
        lit *= .3 + .7 * nrm.a;
        vLit = lit + uFire * misc.y / 255. * 1.15;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp sampler2DArray;
      varying vec3 vTint, vLit; varying vec2 vUv; varying float vGlow; flat varying float vSheet;
      uniform sampler2DArray uSheets;
      ${fogPars}
      ${wet}
      void main(){
        if(drowned()) discard;
        vec4 t = texture(uSheets, vec3(vUv, vSheet));
        if(vSheet > ${(CUT - 0.5).toFixed(1)}){
          vec2 px = vUv * ${EDGE}.;
          float lod = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px)))));
          if(t.a * (1. + lod * .3) < .5) discard;
        }
        vec2 where = vec2(vWorld.x + vWorld.z * .8, vWorld.y * .8 + vWorld.x * .3 - vWorld.z * .4);
        float worn = airNoise(where * .13) * .6 + airNoise(where * .41 + 7.) * .4;
        vec3 own = t.rgb * vTint;
        vec3 c = mix(own * (.84 + .32 * worn) * vLit, own * 1.5, vGlow);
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
        if(drowned()) discard;
        float r = dot(vAt, vAt);
        if(r > 1.) discard;
        float d = distance(vWorld, cameraPosition), f = exp(-d / (uFogRange.y * 1.1));
        float k = (1. - r) * (1. - r) * .55 + smoothstep(.07, .02, r) * .9;
        vec3 c = vTint * k * vLit * (.25 + .75 * f);
        gl_FragColor = vec4(c * (1. - .9 * uLens) * (1. - .7 * uBeat), 1.);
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
      uniform vec3 uSun, uAmbient, uHole;
      ${fogPars}
      ${wet}
      void main(){
        if(drowned()) discard;
        // Threads as lines while they can be told apart, then as the haze they add up to.
        float s = vWay.x / vWay.z, w = max(fwidth(s), 1e-4), r = vWay.w / vWay.z, id = floor(s), blur = smoothstep(.25, .8, w);
        float sharp = smoothstep(r * .5 + w * .5, r * .5 - w * .5, abs(fract(s) - .5)) * min(1., r / w + .35);
        float line = mix(sharp, r, blur), tone = mix(airHash(vec2(id, 3.)), .5, blur);
        // Bunches of them, seen from far.
        line *= mix(1., .55 + .9 * airNoise(vec2(vWay.x * .21, 1.)), .7);
        float far = length(uHole - vWorld);
        vec3 lit = uAmbient * .95 + uSun * (.35 + 1.1 / (1. + far * far / 40000.));
        gl_FragColor = vec4(airy(vTint * lit * (.72 + .5 * tone)), clamp(line * vSolid, 0., 1.));
        #include <colorspace_fragment>
      }`,
  });
  return { solid, halo, veil, uniforms };
}

/** Hand the arrays to the card. */
export function meshes(b: Brush, ink: ReturnType<typeof inks>) {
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
  put(ink.solid, b.index.done(), { position: [b.pos.done(), 3, false], uv: [b.uvs.done(), 2, false], nrm: [b.nrm.done(), 4, true], tone: [b.tone.done(), 4, true], misc: [b.misc.done(), 4, false] }, 0);
  for (const [p, m, order] of [[b.veil, ink.veil, 1], [b.halo, ink.halo, 2]] as const) put(m, p.index.done(), { position: [p.pos.done(), 3, false], way: [p.way.done(), 4, false], tone: [p.tone.done(), 4, true], misc: [p.misc.done(), 4, false] }, order);
  return { group, parts };
}
