/**
 * Weather and air that belong to one place: lint falling through a shaft of light, dust, spores, rain and where it lands, loose thread,
 * steam, light through water, lightning, heat. Each is one draw, runs on the GPU by the clock and needs no update.
 *
 * In a `live` half:
 *   const lint = falling('lint', r.p(-4, 0, -4), r.p(4, 14, 4), { color: 0xe6e4f0 });   // a box in the world, lowest and highest corner
 *   r.m.group.add(lint.mesh);
 *   lint.level(0.3);                                                                    // thinner; 0 is none and costs nothing
 *
 *   falling   'lint' 'wool' 'dust' 'spores' 'embers' 'rain' 'drops' 'threads' 'silt'
 *   splashes  where rain lands: rings on wet slates or water, over w by d
 *   steam     a column of it, coloured, that comes in gusts if you change its level
 *   ripples   the net of light that moving water throws on a floor or a wall
 *   storm     lightning: call it every step
 *   heat      0..1: the picture wavers as over a kiln. Set it when the hero steps in, take it back when she leaves
 *
 * See them all, one to a bay: node tools/underloom/kit-sheet.mjs air rooms --out air.png
 */
import * as T from 'three';
import type { V3 } from '../game/types';
import { air, calm, fogPars } from './air';
import { random } from './noise';
import { frame, sprites, type SpriteRow } from './fx/sprites';

export interface Patch {
  mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  /** 1 as made, 0 gone. */
  level(k: number): void;
  dispose(): void;
}
interface Sort {
  /** Metres a second. All of a sort move alike, so the box can wrap without a jump. */
  way: [number, number, number];
  wander: number;
  /** Smallest and largest, metres. */
  size: [number, number];
  /** How many in 1000 cubic metres. */
  thick: number;
  /** 0 fluff from the sheet, 1 round, 2 needle along its way, 3 a loose thread. */
  shape: 0 | 1 | 2 | 3;
  row?: SpriteRow;
  /** Its own light: 0 takes the fog like everything else. */
  glow?: number;
  /** How often it winks: by growing small, since a dim one is a dark dot against the sky. */
  wink?: number;
  /** What colour it is if nobody says. */
  tone?: number;
}
const sorts = {
  lint: { way: [0.14, -0.34, 0.08], wander: 0.6, size: [0.05, 0.16], thick: 60, shape: 0, row: 'lint' },
  wool: { way: [0.3, -0.7, 0.16], wander: 0.7, size: [0.12, 0.4], thick: 30, shape: 0, row: 'lint' },
  dust: { way: [0.05, -0.05, 0.03], wander: 0.35, size: [0.018, 0.045], thick: 120, shape: 1, glow: 0.25 },
  spores: { way: [0.04, 0.13, 0.02], wander: 0.8, size: [0.03, 0.08], thick: 36, shape: 1, glow: 1, wink: 0.7, tone: 0xf2e6c8 },
  embers: { way: [0.2, 0.9, 0.05], wander: 0.4, size: [0.02, 0.05], thick: 40, shape: 1, glow: 1, wink: 2.2, tone: 0xffa452 },
  rain: { way: [1.7, -17, 0.7], wander: 0, size: [0.3, 0.7], thick: 70, shape: 2 },
  drops: { way: [0, -7, 0], wander: 0, size: [0.08, 0.14], thick: 4, shape: 2, glow: 0.4 },
  threads: { way: [0.3, 0.05, 0.12], wander: 1, size: [0.4, 1.4], thick: 5, shape: 3 },
  silt: { way: [0.06, 0.03, 0.05], wander: 0.5, size: [0.015, 0.05], thick: 90, shape: 1, glow: 0.2 },
} satisfies Record<string, Sort>;
export type FallingSort = keyof typeof sorts;

const card = () => {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const patch = (g: T.InstancedBufferGeometry, m: T.ShaderMaterial, name: string, n: number, amount?: { value: number }): Patch => {
  const mesh = new T.Mesh(g, m);
  g.instanceCount = n;
  mesh.name = name;
  return {
    mesh,
    level(k) {
      // Fewer of them, not fainter ones: half-seen flakes look like dirt on the glass.
      if (amount) amount.value = k;
      else g.instanceCount = Math.round(n * Math.min(1, k));
      mesh.visible = k > 0.004;
    },
    dispose() {
      g.dispose();
      m.dispose();
      mesh.removeFromParent();
    },
  };
};
const around = (g: T.BufferGeometry, lo: V3, hi: V3, more = 1) => (g.boundingSphere = new T.Sphere(lo.clone().add(hi).multiplyScalar(0.5), lo.distanceTo(hi) / 2 + more));

/** What drifts or falls between two corners of the world. Thins out towards the box's sides, so it has no edge. */
export function falling(sort: FallingSort, lo: V3, hi: V3, o: { color?: number; n?: number; thick?: number; wind?: [number, number]; size?: number; glow?: number } = {}): Patch {
  const s: Sort = sorts[sort],
    box = hi.clone().sub(lo),
    n = Math.max(3, Math.min(s.shape === 2 ? 2600 : 900, Math.round((o.n ?? ((box.x * box.y * box.z) / 1000) * s.thick * (o.thick ?? 1)) * (calm ? 0.5 : 1)))),
    r = random(((lo.x * 7 + lo.z * 13 + n) | 0) & 0xffff),
    g = card(),
    at = new Float32Array(n * 4),
    uv = new Float32Array(n * 4),
    slow = calm ? 0.4 : 1,
    way = new T.Vector3(s.way[0] + (o.wind?.[0] ?? 0), s.way[1] * (s.shape === 2 ? 1 : slow), s.way[2] + (o.wind?.[1] ?? 0));
  for (let i = 0; i < n; i++) {
    at.set([r(), r(), r(), r()], i * 4);
    uv.set(s.row ? frame(s.row, (r() * 8) | 0) : [0, 0, 1, 1], i * 4);
  }
  g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4));
  g.setAttribute('aUv', new T.InstancedBufferAttribute(uv, 4));
  around(g, lo, hi);
  const m = new T.ShaderMaterial({
    uniforms: {
      ...air,
      map: { value: sprites() },
      uLo: { value: lo.clone() },
      uBox: { value: box },
      uWay: { value: way },
      uSort: { value: new T.Vector4(s.size[0] * (o.size ?? 1), s.size[1] * (o.size ?? 1), s.wander * slow, calm ? 0 : (s.wink ?? 0)) },
      uTone: { value: new T.Color(o.color ?? s.tone ?? 0xe8e4e0) },
      uGlow: { value: o.glow ?? s.glow ?? 0 },
      // What each one looks like. A switch, not a define, so every sort of weather is one program (world/warm.ts).
      uShape: { value: s.shape },
    },
    side: T.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aAt, aUv;
      varying vec2 vUv, vAt; varying vec3 vWorld; varying float vShade, vSeed;
      uniform vec3 uLo, uBox, uWay; uniform vec4 uSort; uniform float uTime; uniform int uShape;
      void main(){
        vec3 u = fract(aAt.xyz + uWay * uTime / uBox), p = uLo + u * uBox;
        p.x += sin(uTime * .5 + aAt.w * 40.) * uSort.z; p.z += cos(uTime * .43 + aAt.x * 50.) * uSort.z * .8; p.y += sin(uTime * .37 + aAt.z * 50.) * uSort.z * .4;
        vec3 e = min(u, 1. - u) * uBox;
        float edge = smoothstep(0., 1.4, min(e.x, e.z)) * smoothstep(0., .5, e.y), d = distance(p, cameraPosition);
        float s = mix(uSort.x, uSort.y, aAt.w * aAt.w) * edge * smoothstep(.5, 2.4, d) * (1. - .7 * step(.01, uSort.w) * (.5 + .5 * sin(uTime * uSort.w + aAt.z * 60.)));
        vAt = uv; vUv = aUv.xy + uv * aUv.zw; vSeed = aAt.x * 40.;
        vShade = mix(.72 + .5 * aAt.y, 1., step(.01, uSort.w));
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec2 q = position.xy;
        if(uShape == 2){
          // A needle lies along the way it falls and is as thin as a pixel lets it be.
          up = normalize(-uWay); right = normalize(cross(up, p - cameraPosition)); q *= vec2(max(.016, d * .0019), 1.) / vec2(max(s, .001), 1.);
        } else {
          float a = uTime * (aAt.x - .5) * 1.2 + aAt.z * 6.28, sn = sin(a), cs = cos(a);
          if(uShape == 3){ sn *= .5; cs = sqrt(1. - sn * sn); }
          q = mat2(cs, sn, -sn, cs) * q;
        }
        vWorld = p + (right * q.x + up * q.y) * s;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv, vAt; varying float vShade, vSeed;
      uniform sampler2D map; uniform vec3 uTone; uniform float uGlow; uniform int uShape;
      ${fogPars}
      void main(){
        if(uShape == 0){
          if(texture2D(map, vUv).a < .5) discard;
        } else if(uShape == 1){
          if(length(vAt - .5) > .5) discard;
        } else if(uShape == 2){
          if(abs(vAt.x - .5) > .5 * vAt.y) discard;
        } else {
          // A loose end: one line across the card, curling as it goes.
          float t = vAt.x, y = .5 + sin(t * 7. + vSeed + uTime * .9) * .16 * (.3 + t) + sin(t * 15. + vSeed * 2. - uTime * .6) * .06;
          if(abs(vAt.y - y) > .5 * fwidth(vAt.y) + .012) discard;
        }
        vec3 c = uTone * vShade;
        gl_FragColor = vec4(mix(airy(c), c, uGlow), 1.);
        #include <colorspace_fragment>
      }`,
  });
  return patch(g, m, `falling ${sort}`, n);
}

/** Rings where drops land, on a flat `w` by `d` with its middle at `at`. */
export function splashes(at: V3, w: number, d: number, o: { color?: number; n?: number; size?: number } = {}): Patch {
  const n = Math.min(500, Math.round((o.n ?? w * d * 0.35) * (calm ? 0.3 : 1))),
    r = random(((at.x * 7 + at.z * 13 + n) | 0) & 0xffff),
    g = card();
  g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4));
  around(g, at.clone().add(new T.Vector3(-w / 2, 0, -d / 2)), at.clone().add(new T.Vector3(w / 2, 0, d / 2)));
  const m = new T.ShaderMaterial({
    uniforms: { ...air, uAt: { value: at.clone() }, uWide: { value: new T.Vector3(w, o.size ?? 0.2, d) }, uTone: { value: new T.Color(o.color ?? 0xdfe8ea) } },
    vertexShader: /* glsl */ `
      attribute vec4 aAt; varying vec2 vAt; varying float vAge; varying vec3 vWorld;
      uniform vec3 uAt, uWide; uniform float uTime;
      void main(){
        float t = uTime * (.9 + aAt.w * .5) + aAt.w * 9., turn = floor(t);
        vAge = fract(t); vAt = position.xy * 2.;
        // Never twice in one place.
        vec2 p = fract(aAt.xy + vec2(.618, .755) * turn) - .5;
        vWorld = uAt + vec3(p.x * uWide.x, .02, p.y * uWide.z) + vec3(position.x, 0., -position.y) * uWide.y * (.3 + vAge) * (.6 + aAt.z * .7);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying float vAge; uniform vec3 uTone;
      ${fogPars}
      void main(){
        float r = length(vAt), w = .26 * (1. - vAge);
        if(vAge > .8 || r > 1. || r < 1. - w - fwidth(r)) discard;
        gl_FragColor = vec4(airy(uTone), .6 * (1. - vAge));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  return patch(g, m, 'splashes', n);
}

/** Rises from `at`, `high` metres, `wide` at the top. `level` 0..1 opens and shuts it. */
export function steam(at: V3, o: { high?: number; wide?: number; color?: number; n?: number; lean?: [number, number]; rate?: number; amount?: number } = {}): Patch {
  const n = Math.round((o.n ?? 16) * (calm ? 0.6 : 1)),
    high = o.high ?? 5,
    wide = o.wide ?? 2.4,
    r = random(((at.x * 7 + at.z * 13) | 0) & 0xffff),
    g = card(),
    amount = { value: o.amount ?? 1 };
  g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? r() : i / 4 / n))), 4));
  around(g, at, at.clone().add(new T.Vector3(0, high, 0)), wide * 2);
  const m = new T.ShaderMaterial({
    uniforms: {
      ...air,
      uAt: { value: at.clone() },
      uWide: { value: new T.Vector4(wide, high, o.lean?.[0] ?? 0.4, o.lean?.[1] ?? 0.2) },
      uTone: { value: new T.Color(o.color ?? 0xd8d2cc) },
      uRate: { value: (o.rate ?? 0.16) * (calm ? 0.5 : 1) },
      uAmount: amount,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aAt; varying vec2 vAt; varying vec2 vAge; varying vec3 vWorld;
      uniform vec3 uAt; uniform vec4 uWide; uniform float uTime, uRate;
      void main(){
        float t = fract(uTime * uRate + aAt.x), a = aAt.y * 6.28;
        vAge = vec2(t, aAt.z); vAt = position.xy * 2.;
        float s = uWide.x * (.22 + .95 * sqrt(t)) * (.8 + aAt.w * .4);
        vec3 p = uAt + vec3(uWide.z * t * t * uWide.y * .4 + sin(a + t * 4.) * uWide.x * .3 * t, uWide.y * (1. - (1. - t) * (1. - t)) * (.8 + .2 * aAt.w), uWide.w * t * t * uWide.y * .4 + cos(a + t * 3.) * uWide.x * .3 * t);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        float turn = a + t * (aAt.w - .5) * 2.; vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
        vWorld = p + (right * q.x + up * q.y) * s;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying vec2 vAge; uniform vec3 uTone; uniform float uAmount;
      ${fogPars}
      void main(){
        // A lump with a torn edge, in two flat tones: lit above, darker below.
        float n = airNoise(vAt * 2.3 + vAge.y * 40. + vAge.x * 2.) * .6 + airNoise(vAt * 5.1 - vAge.y * 20.) * .4, r = length(vAt) + (n - .5) * .75;
        float body = smoothstep(.92, .5, r) * .55 + smoothstep(.66, .56, r) * .25;
        float a = body * smoothstep(0., .12, vAge.x) * (1. - vAge.x) * uAmount * .62 * smoothstep(.6, 2.6, distance(vWorld, cameraPosition));
        if(a < .01) discard;
        vec3 c = uTone * (.82 + .3 * step(.5, n + vAt.y * .25));
        gl_FragColor = vec4(airy(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const p = patch(g, m, 'steam', n, amount);
  p.mesh.renderOrder = 4;
  return p;
}

/** Light that water throws: lies on a floor (or, with `wall`, stands against one facing that yaw). Added to what is there. */
export function ripples(at: V3, w: number, d: number, o: { color?: number; level?: number; size?: number; wall?: number } = {}): Patch {
  const g = card(),
    amount = { value: o.level ?? 0.32 },
    yaw = o.wall ?? 0,
    across = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(w),
    up = o.wall === undefined ? new T.Vector3(0, 0, -d) : new T.Vector3(0, d, 0);
  if (o.wall === undefined) across.set(w, 0, 0);
  around(g, at, at, Math.hypot(w, d));
  const m = new T.ShaderMaterial({
    uniforms: { ...air, uAt: { value: at.clone() }, uAcross: { value: across }, uUp: { value: up }, uTone: { value: new T.Color(o.color ?? 0xbfeee0) }, uAmount: amount, uSize: { value: new T.Vector3(w, d, o.size ?? 1.1) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `varying vec2 vAt; varying vec3 vWorld; uniform vec3 uAt, uAcross, uUp;
      void main(){ vAt = position.xy; vWorld = uAt + uAcross * position.x + uUp * position.y; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying vec3 vWorld; uniform vec3 uTone, uSize; uniform float uAmount, uTime, uLens; uniform vec2 uFogRange;
      float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
      void main(){
        // Distance to the nearest edge between wandering cells: the net.
        vec2 p = floor(vAt * uSize.xy * 14.) / 14. / uSize.z, i = floor(p), f = fract(p); float a = 9., b = 9.;
        for(int y = -1; y < 2; y++) for(int x = -1; x < 2; x++){
          vec2 o = vec2(x, y); float h = hash(i + o + 40.);
          float l = length(o + .5 + .42 * vec2(sin(uTime * ${calm ? '.25' : '.8'} + h * 40.), cos(uTime * ${calm ? '.2' : '.7'} + h * 90.)) - f);
          if(l < a){ b = a; a = l; } else b = min(b, l);
        }
        // Bright only where the water gathers the light: broken, never a whole net.
        float some = smoothstep(.35, .75, .45 + .5 * sin(p.x * 1.7 + uTime * .3) * sin(p.y * 1.3 - uTime * .23));
        float net = (smoothstep(.13, .0, b - a) * .45 + smoothstep(.035, .0, b - a) * .7) * (.25 + .75 * some);
        vec2 e = .5 - abs(vAt);
        float k = net * smoothstep(0., .16, min(e.x, e.y)) * uAmount * (1. - .8 * uLens) * exp(-distance(vWorld, cameraPosition) / uFogRange.y * 2.4);
        gl_FragColor = vec4(uTone * k, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const p = patch(g, m, 'ripples', 1, amount);
  p.mesh.renderOrder = 3;
  return p;
}

/**
 * Lightning. `const flash = storm({ strike: (near) => … })`, then `r.every(flash)`. Everything outside brightens for a moment, twice;
 * `strike` is called as it does, for the thunder (wait 1 + 4 * (1 - near) seconds). Under reduced motion it is one slow, faint swell.
 */
export function storm(o: { every?: [number, number]; strike?: (near: number) => void; seed?: number } = {}) {
  const [low, high] = o.every ?? [9, 26],
    r = random(o.seed ?? 11);
  let wait = low * (0.5 + r()),
    t = 9,
    near = 0;
  return (dt: number) => {
    if ((wait -= dt) < 0) {
      wait = low + r() * (high - low);
      near = 0.35 + r() * 0.65;
      t = 0;
      o.strike?.(near);
    }
    t += dt;
    const k = calm ? Math.max(0, Math.sin(Math.min(1, t / 1.6) * Math.PI)) * 0.2 : Math.max(0, 1 - t / 0.09) + (t > 0.14 ? Math.max(0, 1 - (t - 0.14) / 0.42) * 0.8 : 0);
    air.uBolt.value = k * near;
  };
}
/** No longer in the storm. */
export const calmDown = () => void (air.uBolt.value = 0);
/** Air over a kiln. 0 to 1. */
export const heat = (k: number) => void (air.uKiln.value = calm ? 0 : k);
