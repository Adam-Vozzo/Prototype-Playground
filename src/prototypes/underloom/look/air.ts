/** The air itself: one set of uniforms and one piece of shader that scenery, creatures, sky, water and particles share. */
import * as T from 'three';
import type { Palette } from '../game/types';

export const LIVE = 4;
const MISTS = 2;
/** Whoever would rather not be flashed at. */
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An area change, the Lens or the Beat recolours everything at once through these. */
export const air = {
  uFog: { value: new T.Color(0x8fac88) },
  /** Sky overhead. */
  uFogHigh: { value: new T.Color(0x4f7464) },
  /** Sky just above the horizon. */
  uSkyLow: { value: new T.Color(0xa9c29b) },
  uSunGlow: { value: new T.Color(0xdcebc4) },
  uSunDir: { value: new T.Vector3(0.4, 0.8, 0.3) },
  uFogRange: { value: new T.Vector2(8, 80) },
  /** Thick air in drops: height it starts, thickness, metres to full strength. */
  uLow: { value: new T.Vector3(-1e4, 0, 1) },
  uLowTone: { value: new T.Color(0x000000) },
  /** Boxes of thicker air (see mist.ts): lowest corner and thickness per metre, highest corner, colour. */
  uMistLow: { value: Array.from({ length: MISTS }, () => new T.Vector4()) },
  uMistHigh: { value: Array.from({ length: MISTS }, () => new T.Vector3()) },
  uMistTone: { value: Array.from({ length: MISTS }, () => new T.Vector3()) },
  uTime: { value: 0 },
  /** 0..1 the Beat: everything goes dark and shakes. */
  uBeat: { value: 0 },
  /** 0..1 the Lens: the world drops to one hue so scannable things stand out. */
  uLens: { value: 0 },
  /** The nearest burning things: position and reach, then colour. */
  uLive: { value: Array.from({ length: LIVE }, () => new T.Vector4()) },
  uLiveTone: { value: Array.from({ length: LIVE }, () => new T.Vector3()) },
};
export interface Mist {
  box: T.Box3;
  color: T.Color;
  /** How much one metre of it hides, 0..1. */
  amount: number;
}
/** Every box of mist in this area. The shader only knows the nearest two. */
export const mists: Mist[] = [];
/** Pick the mists that matter from here. The sky calls this before each frame. */
export function nearAir(eye: T.Vector3) {
  if (mists.length > MISTS) mists.sort((a, b) => a.box.distanceToPoint(eye) - b.box.distanceToPoint(eye));
  for (let i = 0; i < MISTS; i++) {
    const m = mists[i],
      low = air.uMistLow.value[i];
    if (!m) {
      low.w = 0;
      continue;
    }
    low.set(m.box.min.x, m.box.min.y, m.box.min.z, m.amount);
    air.uMistHigh.value[i].copy(m.box.max);
    air.uMistTone.value[i].set(m.color.r, m.color.g, m.color.b);
  }
}
/** Start an area's air afresh, before it is built. */
export function setAir(p: Palette) {
  mists.length = 0;
  air.uFog.value.setHex(p.fog);
  air.uFogHigh.value.setHex(p.skyTop);
  air.uSkyLow.value.setHex(p.skyLow);
  air.uSunGlow.value.setHex(p.sun);
  air.uSunDir.value.fromArray(p.sunDir).normalize();
  air.uFogRange.value.set(p.fogNear, p.fogFar);
  // Without a floor of its own, a drop fills with the fog a shade darker.
  const l = p.low ?? { y: -7, color: -1, thickness: 0.75, soften: 26 };
  air.uLow.value.set(l.y, l.thickness, l.soften);
  if (l.color < 0) air.uLowTone.value.copy(air.uFog.value).lerp(air.uFogHigh.value, 0.55).multiplyScalar(0.72);
  else air.uLowTone.value.setHex(l.color);
}

/** `skyTone(v)`: the bare sky in a direction, before clouds. Fog fades to exactly this, so nothing far away has an edge. */
export const skyPars = /* glsl */ `
  uniform vec3 uFog, uFogHigh, uSkyLow, uSunGlow, uSunDir, uLowTone, uLow;
  uniform float uTime, uBeat, uLens;
  float airHash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
  float airNoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(airHash(i), airHash(i + vec2(1, 0)), f.x), mix(airHash(i + vec2(0, 1)), airHash(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 skyTone(vec3 v){
    vec3 c = mix(uFog, uSkyLow, smoothstep(.02, .17, v.y));
    c = mix(c, uFogHigh, smoothstep(.12, .85, v.y));
    c = mix(c, uLowTone, smoothstep(-.06, -.55, v.y) * uLow.y);
    float s = max(0., dot(v, uSunDir));
    return c + uSunGlow * (s * s * s * s * .07);
  }
  uniform vec4 uMistLow[${MISTS}]; uniform vec3 uMistHigh[${MISTS}], uMistTone[${MISTS}];
  /** What the boxes of mist do to a colour d metres away along v. */
  vec3 misted(vec3 c, vec3 v, float d){
    vec3 per = 1. / (v + step(abs(v), vec3(1e-5)) * 1e-4);
    for(int i = 0; i < ${MISTS}; i++){
      if(uMistLow[i].w <= 0.) continue;
      vec3 a = (uMistLow[i].xyz - cameraPosition) * per, b = (uMistHigh[i] - cameraPosition) * per, n = min(a, b), f = max(a, b);
      float in_ = max(max(n.x, n.y), max(n.z, 0.)), out_ = min(min(f.x, f.y), min(f.z, d));
      if(out_ <= in_) continue;
      // Thick in the middle, nothing at the sides: judged where the eye's path through it is halfway.
      vec3 mid = cameraPosition + v * (in_ + out_) * .5, half_ = (uMistHigh[i] - uMistLow[i].xyz) * .5;
      vec3 k = 1. - smoothstep(vec3(.45, .2, .45), vec3(1.), abs(mid - uMistLow[i].xyz - half_) / half_);
      if(mid.y < uMistLow[i].y + half_.y) k.y = 1.;
      float curl = .55 + .9 * airNoise(mid.xz * .35 + vec2(uTime * .11, mid.y * .5));
      c = mix(c, uMistTone[i], 1. - exp(-(out_ - in_) * uMistLow[i].w * k.x * k.y * k.z * curl));
    }
    return c;
  }
  /** One hue, darker, with the lights kept: what the Lens leaves of the world. */
  vec3 drained(vec3 c){
    float l = dot(c, vec3(.3, .59, .11));
    vec3 ink = mix(vec3(.004, .014, .02), vec3(.36, .53, .55), smoothstep(0., .75, l) * .86);
    return mix(c, ink, uLens * .92);
  }
  /** The Beat: shade hangs in bars from above and slides down, thickest far away. */
  float bars(vec3 at, float d){
    float side = dot(at.xz, vec2(.17, .115)), run = uTime * 2.6;
    float b = smoothstep(.5, .78, airNoise(vec2(side * 1.7, at.y * .035 + run * .5)));
    b = max(b, smoothstep(.62, .84, airNoise(vec2(side * 6., at.y * .05 + run))));
    return b * (.22 + .5 * smoothstep(8., 70., d));
  }`;

/** Fog, Lens and Beat for any fragment shader: spread `air` into the uniforms, set `vWorld` in the vertex shader, end with `c = airy(c)`. */
export const fogPars = /* glsl */ `
  uniform vec2 uFogRange;
  ${skyPars}
  varying vec3 vWorld;
  vec3 airy(vec3 c){
    vec3 to = vWorld - cameraPosition;
    float d = length(to);
    vec3 v = to / max(d, .001);
    float f = 1. - exp(-pow(max(0., d - uFogRange.x) / (uFogRange.y - uFogRange.x) * 1.7, 1.25));
    vec3 far = skyTone(v);
    // Shadows go first: distance lifts the darks before it touches the lights.
    float l = dot(c, vec3(.3, .59, .11)), g = dot(far, vec3(.3, .59, .11));
    c = mix(c, far, min(1., f * mix(1.22, 1., smoothstep(0., g, l))));
    // Drops fill up.
    float low = smoothstep(uLow.x, uLow.x - uLow.z, vWorld.y) * uLow.y;
    c = mix(c, uLowTone, low * (1. - exp(-d * .09)));
    c = misted(c, v, d);
    c = drained(c);
    if(uBeat > .01) c = mix(c, uLowTone * .25, uBeat * bars(vWorld, d)) * (1. - uBeat * .38);
    return c;
  }`;
