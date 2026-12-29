/** The air itself: one set of uniforms and one piece of shader that scenery, creatures, sky, water and particles share. */
import * as T from 'three';
import type { Palette } from '../game/types';

export const LIVE = 4;
const MISTS = 2;
const wish = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
/** Whoever would rather not be flashed at. Kept current: people change it while they play. */
export let calm = wish?.matches ?? false;
wish?.addEventListener('change', (e) => (calm = e.matches));

/** An area change or the Lens recolours everything at once through these. */
export const air = {
  /** The lighter picture, never read by play. */
  uLight: { value: false },
  uFog: { value: new T.Color(0x8fac88) },
  /** Sky overhead. */
  uFogHigh: { value: new T.Color(0x4f7464) },
  /** Sky just above the horizon. */
  uSkyLow: { value: new T.Color(0xa9c29b) },
  uSunGlow: { value: new T.Color(0xdcebc4) },
  uSunDir: { value: new T.Vector3(0.4, 0.8, 0.3) },
  uFogRange: { value: new T.Vector2(8, 80) },
  /** What distance turns things into out of doors, and how much of that there is here (0 in a shut room: plain fog). */
  uHaze: { value: new T.Vector4(0.4, 0.42, 0.45, 0) },
  /** How much of light and shade is left in that haze. */
  uRelief: { value: 0 },
  /** Thick air in drops: height it starts, thickness, metres to full strength. */
  uLow: { value: new T.Vector3(-1e4, 0, 1) },
  uLowTone: { value: new T.Color(0x000000) },
  /** Boxes of thicker air (see mist.ts): lowest corner and thickness per metre, highest corner, colour. */
  uMistLow: { value: Array.from({ length: MISTS }, () => new T.Vector4()) },
  uMistHigh: { value: Array.from({ length: MISTS }, () => new T.Vector3()) },
  uMistTone: { value: Array.from({ length: MISTS }, () => new T.Vector3()) },
  uTime: { value: 0 },
  /** The hero's middle. Loose things between it and the camera thin out (see `veil` in materials.ts). */
  uHero: { value: new T.Vector3(0, -1e4, 0) },
  /** Only the follow camera should cut through a body. Keep faces whole for portraits and scenes. */
  uVeilBodies: { value: 0 },
  /** The wall of dust a blow throws up (look/fx/blast.ts): where it closes in on, and how far off it still is. */
  uFront: { value: new T.Vector4(0, 0, 0, 1e4) },
  /** How solid that wall is, how thick the air is once it has arrived, and the heading its pattern is centred on. */
  uDust: { value: new T.Vector3(0, 0, 0) },
  /** 0..1 lightning, now. */
  uBolt: { value: 0 },
  /** 0..1 the picture wavers as over a kiln (post.ts). */
  uKiln: { value: 0 },
  /** How golden the haze is towards the sun: 0 where nobody sees out .. 1 in the open. */
  uGold: { value: 0 },
  /** Sunlight has bleached everything but what stands in the shade. How bright a wall's light is there, and in the full sun; how much it takes. */
  uBleach: { value: new T.Vector3(1, 2, 0) },
  /** 0..1 the lamps are out and the sun has gone in: walls and people keep half their colour and take on the cold of it. */
  uWan: { value: 0 },
  /** How far from where (x and z) it has got; over all of it, unless somebody is showing it come. And how much of it lamps and lit windows are spared. */
  uWanAt: { value: new T.Vector4(0, 0, 1e5, 1) },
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
    // Smoke with the sun in it, as long as there is one.
    const gone = air.uWan.value * 0.9,
      { r, g, b } = air.uFog.value;
    air.uMistTone.value[i].set(m.color.r + (r - m.color.r) * gone, m.color.g + (g - m.color.g) * gone, m.color.b + (b - m.color.b) * gone);
  }
}
/** Start an area's air afresh, before it is built. */
export function setAir(p: Palette) {
  mists.length = 0;
  air.uDust.value.set(0, 0, 0);
  tintAir(p);
}
/** The haze of a place: cooler and deeper than its fog, so that hills and houses stand against the sky in it. */
const HAZES: Record<string, number> = { selvage: 0xa38c94, thrums: 0x86a49b, drifts: 0xa6a0c2, creel: 0x9490ae, dye: 0x98707f, moth: 0x86a6ae, harness: 0xb09080, treadles: 0x55868a, crown: 0x7c93b0, roll: 0xab8a80, reed: 0x8896ac, cards: 0xa4988e };
export const hazeOf = (p: Palette, region = '') => new T.Color(p.haze ?? HAZES[region] ?? p.fog).lerp(new T.Color(0x6f86a4), p.haze === undefined && !HAZES[region] ? 0.5 : 0);
/** Its colours and depths alone: walking from one room into another. */
export function tintAir(p: Palette) {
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
  const h = hazeOf(p);
  air.uHaze.value.set(h.r, h.g, h.b, p.hazy ?? 0);
  air.uRelief.value = p.relief ?? 0;
  const open = 1 - Math.min(1, Math.max(0, (130 - p.fogFar) / 90));
  air.uGold.value = open;
  // Between the brightest shade and half the sun.
  const shade = lum(new T.Color(p.ambient)) * 1.02,
    sun = lum(air.uSunGlow.value) * p.sunPower;
  air.uBleach.value.set(shade, shade + sun * 0.62, p.faded ?? 0.42);
  air.uWan.value = p.wan ?? 0;
  if (p.wan) air.uSunGlow.value.lerp(cold, p.wan * 0.85);
}
const cold = new T.Color(0x8fa6bc);
const lum = (c: T.Color) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
/** `skyTone(v)`: the bare sky in a direction, before clouds. Fog fades to exactly this, so nothing far away has an edge. */
export const skyPars = /* glsl */ `
  uniform vec3 uFog, uFogHigh, uSkyLow, uSunGlow, uSunDir, uLowTone, uLow;
  uniform float uTime, uLens, uBolt, uGold;
  uniform vec4 uFront; uniform vec3 uDust;
  float airHash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
  float airNoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(airHash(i), airHash(i + vec2(1, 0)), f.x), mix(airHash(i + vec2(0, 1)), airHash(i + vec2(1, 1)), f.x), f.y);
  }
  /** Plain haze from a few degrees over the horizon all the way down: land fades into it and leaves no edge. */
  vec3 skyTone(vec3 v){
    float s = dot(v, uSunDir) * .5 + .5, low = smoothstep(.75, .05, v.y);
    // One hour of the day in every place: gold where the sun stands, and the far side of the sky cooler for it.
    vec3 near = mix(uFog, uSkyLow, .55 * s * s) + uSunGlow * (s * s * s * s * .1);
    near = mix(near, near * vec3(.9, .95, 1.04), (1. - s) * .8);
    vec3 fog = mix(uFog, near, uGold);
    vec3 c = mix(fog, mix(uSkyLow, fog, .2), smoothstep(.07, .26, v.y));
    c = mix(c, uFogHigh, smoothstep(.16, .9, v.y));
    c = mix(c, uLowTone, smoothstep(-.06, -.55, v.y) * uLow.y * (1. - uGold));
    return c + uSunGlow * (pow(s, 10.) * low * .12 * uGold);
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
  /** A blow's dust, over a colour d metres away along v: it comes in from all sides. */
  vec3 beaten(vec3 c, vec3 v, float d){
    if(uDust.x + uDust.y < .01) return c;
    vec3 dust = mix(vec3(.5, .41, .29), mix(uFog, uSkyLow, .5), .3);
    // Where this look leaves a round wall standing about uFront.xyz.
    vec2 o = cameraPosition.xz - uFront.xz;
    float a = max(dot(v.xz, v.xz), 1e-5), b = dot(o, v.xz), h = b * b - a * (dot(o, o) - uFront.w * uFront.w);
    if(uDust.x > .01 && h > 0.){
      float t = (sqrt(h) - b) / a, R = uFront.w;
      vec2 at = o + v.xz * t;
      float turn = uDust.z, y = cameraPosition.y + v.y * t - uFront.y;
      // Round the wall and up it, in lumps that swell as they come. The seam is behind you.
      vec2 p = vec2(atan(at.x * cos(turn) - at.y * sin(turn), at.x * sin(turn) + at.y * cos(turn)), y / R) * (2.2 * sqrt(R));
      p.y -= uTime * 1.6;
      p += (airNoise(p * 2.7) - .5) * .5;
      // Heads of dust shouldering over each other: which one is in front here, and how high up it we are.
      float near = 9., up = 0.;
      for(int i = 0; i < 9; i++){
        vec2 cell = floor(p) + vec2(i % 3 - 1, i / 3 - 1);
        vec2 to = cell + .5 + (vec2(airHash(cell), airHash(cell + 41.)) - .5) * .7 - p;
        float far = dot(to, to);
        if(far < near){ near = far; up = -to.y; }
      }
      float top = 9. * (.3 + .6 * airNoise(vec2(p.x * .5, 3.)) + .35 * (1. - near));
      vec3 heap = dust * (.17 + .16 * smoothstep(-.3, -.26, up) + .3 * smoothstep(.1, .14, up)) * (.75 + .45 * y / max(top, .1));
      c = mix(c, heap, smoothstep(top, top - .35, y) * step(0., t) * uDust.x * smoothstep(t - .4, t + 1.5, d) * .96);
    }
    // And then you are in it, though never so far in that you lose the hero.
    return mix(c, dust * .24, uDust.y * (1. - exp(-max(0., d - 5.) * .12)));
  }`;

/** Fog, Lens and dust for any fragment shader: spread `air` into the uniforms, set `vWorld` in the vertex shader, end with `c = airy(c)`. */
export const fogPars = /* glsl */ `
  uniform vec2 uFogRange;
  uniform vec4 uHaze;
  uniform float uRelief;
  ${skyPars}
  uniform float uWan; uniform vec4 uWanAt;
  varying vec3 vWorld;
  /** A lit colour with the warmth gone out of it (see uWan). Spared, 0..1: what burns by itself. Before airy. */
  vec3 wan(vec3 c, float spared){
    if(uWan <= 0.) return c;
    float far = distance(vWorld.xz, uWanAt.xy) + (airNoise(vWorld.xz * .3) - .5) * 5. + vWorld.y * .12;
    float k = uWan * (1. - spared) * smoothstep(uWanAt.z, uWanAt.z - 4., far);
    float l = dot(c, vec3(.3, .59, .11));
    return mix(c, mix(l * vec3(.5, .78, 1.18), c * vec3(.66, .82, 1.02), .36) * .5, k);
  }
  vec3 airy(vec3 c){
    c *= 1. + uBolt * .9;
    vec3 to = vWorld - cameraPosition;
    float d = length(to);
    vec3 v = to / max(d, .001);
    // The far country is squeezed together, or hills three kilometres off would be nothing but haze.
    float r = d < 250. ? d : 250. * (1. + log(d / 250.));
    // Out of doors it is thinner towards the sun, so that hills and the great Roll stand up dark against the light.
    r /= 1. + .5 * uGold * smoothstep(.72, .97, dot(v, uSunDir) / max(.2, length(uSunDir.xz)));
    float f = 1. - exp(-pow(max(0., r - uFogRange.x) / (uFogRange.y - uFogRange.x) * 1.7, 1.25));
    vec3 far = skyTone(v);
    if(uHaze.w > 0.){
      // Out of doors what is far off goes flat first, in one colour that isn't the sky's, and only much further off is it lost in the sky. It lies thicker the lower one looks.
      float deep = smoothstep(10., -130., mix(vWorld.y, cameraPosition.y, .35)), s = max(0., dot(v, uSunDir));
      float g = 1. - exp(-pow(max(0., d - 9.) * mix(1., 1.7, deep) / 92., 1.3));
      vec3 flat_ = uHaze.rgb * mix(1., 1.22, deep) + uSunGlow * s * s * s * .1;
      // Two tones of it, if the place asks: what the sun is on, and what it isn't.
      flat_ *= 1. + uRelief * (smoothstep(.02, .4, dot(c, vec3(.3, .59, .11))) - .4);
      flat_ = mix(flat_, far, smoothstep(170., 1500., d) * .85);
      f = mix(f, g * .95, uHaze.w);
      far = mix(far, flat_, uHaze.w);
    }
    // Shadows go first: distance lifts the darks before it touches the lights.
    float l = dot(c, vec3(.3, .59, .11)), g = dot(far, vec3(.3, .59, .11));
    // What the sun is on is several times as bright as the haze, and showed white through any depth of it. Out of doors it comes down with distance to little more than the haze has
    // itself. Not what has the colour of fire, from yellow to red (pink is paint): a lamp is seen from further off than the wall it hangs on.
    if(uHaze.w > 0. && l > 0.){
      float most = max(c.r, max(c.g, c.b)), hue = (1. - min(c.r, min(c.g, c.b)) / most) * smoothstep(-.06, 0., (c.g - c.b) / most), top = g * 1.3;
      float dim = mix(1., min(1., top / l), smoothstep(.04, .36, f) * uHaze.w * (1. - smoothstep(.76, .88, hue)));
      c *= dim;
      l *= dim;
    }
    c = mix(c, far, min(1., f * mix(1.22, 1., smoothstep(0., g, l))));
    // Drops fill up.
    float low = smoothstep(uLow.x, uLow.x - uLow.z, vWorld.y) * uLow.y;
    c = mix(c, uLowTone, low * (1. - exp(-d * .09)));
    c = misted(c, v, d);
    return beaten(drained(c), v, d);
  }`;
