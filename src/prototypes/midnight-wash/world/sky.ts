import * as THREE from 'three';
import type { Leg } from '../core/leg';
import type { PlaceMix } from '../paint/mood';
import { shared } from '../paint/materials';
import { paintClouds } from './far/clouds';
import { birds, dabMaterial, stars } from './far/dabs';
import { makeHorizon } from './far/horizon';
import { OUT, SKY } from './far/wash';

const DOME = /* glsl */ `precision highp float; precision highp sampler2DArray; in vec3 vD; uniform float uDrop;
${SKY}${OUT}
/** Lay one sheet of clouds over c. Tones are cut fairly hard and jittered along the brush, like poster colour. */
void clouds(inout vec3 c, inout float cover, float layer, vec2 p, float amt, float drift, vec4 paint, vec3 air, float airy) {
  if (amt < 0.01) return;
  vec2 u = p + vec2(drift, 0.0) + (vec2(paint.g, paint.a) - 0.5) * vec2(0.7, 0.5);
  vec4 t = sheet(layer, u); if (t.a < 0.01) return;
  vec3 n = vec3(t.rg / t.a * 2.0 - 1.0, t.b / t.a);
  vec2 toM = uMoonAt.xy - p, toS = uSunAt.xy - p; toM.x -= 360.0 * floor(toM.x / 360.0 + 0.5); toS.x -= 360.0 * floor(toS.x / 360.0 + 0.5);
  // Until the sun is near, only cloud lying low over the seam catches any of it.
  float day = clamp(uSunAt.z * 1.4 - uMoonAt.z * 0.6, 0.0, 1.0), near = max(smoothstep(-6.0, -2.5, uSunAt.y), 0.8 * exp(-max(0.0, p.y - 1.0) / 2.6 - pow(toS.x / 60.0, 2.0)));
  vec2 to = mix(toM, toS, day); to.y = max(to.y, 5.0 + abs(to.x) * 0.55) + 5.0; float far = length(to), power = max(max(uMoonAt.z, uSunAt.z), 0.25);
  float face = max(0.0, 1.0 - dot(n.xy, n.xy) * 0.7);
  float l = dot(n.xy, to / far) * 1.08 + face * mix(-0.12, 0.16, smoothstep(15.0, 70.0, far)) + (n.z - 0.45) * 0.28 + (paint.g - 0.5) * 0.16 + (paint.a - 0.5) * 0.22 + (paint.r - 0.5) * 0.2;
  vec3 lit = mix(mix(uCloudShade, uCloudLit, 0.55), uCloudLit * 1.08, exp(-pow(far / 62.0, 2.0)));
  if (layer == 2.0) lit = mix(uCloudShade, lit, 0.62);
  // Before sunrise the light climbs: low cloud has it first, and the highest stays blue the longest.
  float early = smoothstep(-7.0, -5.0, uSunAt.y) * smoothstep(0.0, 1.0, uSunAt.x), t1 = clamp((uSunAt.y + 6.0) / 7.9, 0.0, 1.0), H = mix(3.0, 50.0, t1 * t1 * t1);
  float high = early * (1.0 - t1 * t1 * t1 * t1) * smoothstep(H * 0.6, H * 1.7, p.y + (paint.a - 0.5) * 3.0); near *= 1.0 - high;
  lit = wet(lit, mix(uMid * 1.4, uCloudLit * vec3(0.45, 0.8, 1.1), 0.5), high);
  float a1 = smoothstep(-0.2, 0.12, l), a2 = smoothstep(0.22, 0.4, l), a3 = smoothstep(0.62, 0.74, l);
  vec3 k = mix(uCloudShade * (0.82 + 0.3 * n.z), mix(uCloudShade, lit, 0.42), a1);
  k = mix(k, lit, a2); k = mix(k, mix(lit * (1.32 - 0.14 * high), mix(lit, uCloudRim, 0.55), max(day * near, 0.12 * (1.0 - high))) * (0.9 + 0.24 * paint.g), a3 * power);
  // The town, from below; the light coming through where cloud is thin; far cloud dissolving into the air.
  k += uUnder * (1.0 - n.z) * smoothstep(0.35, -0.6, n.y) * mix(uElectric, (1.0 - high) * 1.6 * (1.0 - t1 * t1), early);
  k = mix(k, mix(lit * 1.2, uCloudRim * 1.15, max(near, 1.0 - day)), (1.0 - smoothstep(0.35, 0.95, t.a)) * smoothstep(-0.1, 0.4, dot(n.xy, to / far)) * exp(-far / 20.0) * power * 0.9);
  // Up in the pass a rain cloud sits down on the valley: its foot is the same colour as the air, so whatever is out there sinks into it.
  float foot = layer == 2.0 ? uPlaces.z : 0.0; k = wet(k, mix(air, uHaze, foot), clamp(mix(airy, 1.0, foot) * exp(-pow(max(0.0, p.y) / mix(4.5, 13.0, foot), mix(1.0, 2.0, foot))) + 0.1 * airy, 0.0, mix(0.92, 1.0, foot)));
  if (layer == 2.0) { float was = 1.0 - foot * exp(-pow(max(0.0, p.y) / 13.0, 2.0)); // The lid has weight: great dark bellies, thin places between them, and rain hanging out of the heaviest.
    vec2 q = vec2(u.x / 26.0, p.y / (7.0 + p.y * 0.35)); float heavy = vnoise(q + vec2(3.0, 5.0)) * 0.65 + vnoise(q * 2.3 + 11.0) * 0.35 + (paint.r - 0.5) * 0.25;
    k = wet(k, uCloudShade * 0.62, smoothstep(0.45, 0.72, heavy) * 0.8 * was * smoothstep(1.0, 6.0, p.y));
    k = wet(k, mix(uCloudLit, uHorizon, 0.5) * 1.15, smoothstep(0.42, 0.2, heavy) * 0.6 * was);
  }
  float a = t.a * amt; c = mix(c, k, a); cover = 1.0 - (1.0 - cover) * (1.0 - a);
}
void main() {
  vec2 p = toSky(normalize(vD)); vec4 paint = sheet(4.0, p);
  if (p.y > 44.0) paint = mix(paint, vec4(0.5, 0.5, 0.0, 0.5), smoothstep(43.0, 44.0, p.y));
  float cover = 0.0, bleed = 0.0;
  vec3 air = skyWash(p, paint), c = air * (0.93 + 0.14 * paint.g);
  if (p.y > -0.4) {
    vec3 thin = mix(vec3(0.13, 0.185, 0.34), uMid * (0.22 / max(0.02, dot(uMid, vec3(0.3, 0.56, 0.14)))), 0.35 * smoothstep(0.1, 0.4, uMid.g / max(0.01, uMid.b) - 0.6));
    c += (thin * paint.b + vec3(0.1, 0.05, 0.06) * paint.b * paint.b) * uStars * 0.75 * smoothstep(0.35, 1.0, uPlaces.z + uPlaces.w * 0.75);
    vec2 m = p - uMoonAt.xy; m.x = (m.x - 360.0 * floor(m.x / 360.0 + 0.5)) * cos(p.y * 0.0174533); float r = length(m);
    vec2 s = p - uSunAt.xy; s.x = (s.x - 360.0 * floor(s.x / 360.0 + 0.5)) * cos(p.y * 0.0174533); float q = length(s);
    // A soft ring round the moon, and the sky lifting towards it.
    c = wet(c, uCloudLit, 0.34 * uMoonAt.z * exp(-r / 12.0)); c = wet(c, uCloudRim, uMoonAt.z * (0.42 * exp(-r / 3.2) + 0.07 * exp(-pow((r - 6.4 - paint.g) / 1.2, 2.0))));
    float fade = smoothstep(43.0, 36.0, p.y);
    clouds(c, cover, 3.0, p, uClouds.w * 0.62 * fade, uDrift * 1.5 + uTime * 0.03, paint, air, 0.35);
    float disc = smoothstep(2.05, 1.9, r + (paint.g - 0.5) * 0.12) * uMoonAt.z;
    float seas = smoothstep(0.5, 0.62, vnoise(m * 0.95 + 3.3)) * 0.2 + smoothstep(0.52, 0.6, vnoise(m * 2.1 + 9.0)) * 0.08 + smoothstep(1.1, 2.1, r) * 0.1;
    c = mix(c, mix(vec3(1.25, 1.16, 0.86), vec3(0.62, 0.7, 0.8), seas * 1.6), disc); bleed = disc * 0.5;
    float sun = smoothstep(2.5, 2.2, q) * uSunAt.z * smoothstep(-1.2, 0.6, p.y); c = mix(c, vec3(3.2, 2.7, 1.7), sun); bleed = max(bleed, sun * 0.7);
    // Shafts of light fanning out of the sunrise.
    float turn = atan(s.x, s.y), ray = vnoise(vec2(turn * 3.1 + uTime * 0.01 + 7.3, 3.0 + q * 0.02)) * 0.7 + vnoise(vec2(turn * 8.0 - uTime * 0.014, 9.0)) * 0.3;
    float shaft = smoothstep(0.42, 0.85, ray) * exp(-q / 13.0) * smoothstep(2.0, 9.0, q) * smoothstep(-0.5, 5.0, uSunAt.y) * uSunAt.z * (1.0 - uRain);
    float before = cover;
    clouds(c, cover, 0.0, p, uClouds.x, uDrift, paint, air, 0.8);
    clouds(c, cover, 1.0, p, uClouds.y * fade, uDrift * 1.9 + uTime * 0.02, paint, air, 0.55);
    clouds(c, cover, 2.0, p, uClouds.z, uDrift * 2.0 + uTime * 0.09, paint, air, 0.6);
    c = wet(c, uSunGlow * 1.25, shaft * 0.5);
    c = fogged(c, p, paint);
    // Rain far off lights up from inside now and then: slow, soft, never overhead.
    float beat = floor(uTime / 7.0), since = fract(uTime / 7.0) * 7.0, where = (hash(vec2(beat, 4.0)) - 0.5) * 110.0;
    float flash = step(0.45, hash(vec2(beat, 8.0))) * smoothstep(0.5, 0.95, uRain) * smoothstep(0.0, 0.12, since) * exp(-since * 1.9) * exp(-pow((p.x - where) / 17.0, 2.0) - p.y / 16.0);
    c = wet(c, vec3(0.75, 0.8, 1.25), flash * 0.85 * (0.55 + 0.9 * paint.a));
    if (p.y > 40.0) c = mix(c, mix(uZenith, uCloudShade, uClouds.z), smoothstep(40.0, 44.0, p.y));
    bleed *= (1.0 - (cover - before) * 0.8) * (1.0 - shutIn());
  }
  if (p.y < 0.4) {
    // Below the horizon: water, or the haze lying over a town, or mist filling the valleys.
    air = fogged(air, p, paint);
    float down = max(0.0, -p.y), dist = min(4000.0, uDrop / tan(max(0.0004, down * 0.0174533)));
    vec2 w = vec2(p.x * 0.0174533 * dist, dist); float near = 1.0 - exp(-down / 3.4);
    float ripple = vnoise(vec2(p.x * (0.5 + 3.5 * exp(-down * 0.5)), log(dist + 1.0) * 26.0 + uTime * 0.12)) * 0.6 + vnoise(vec2(p.x * 1.6 + 40.0, log(dist + 1.0) * 60.0 - uTime * 0.2)) * 0.4;
    vec3 sea = mix(mix(uHaze, air, 0.6), uWater, 0.35 + 0.65 * near) * (0.84 + 0.32 * ripple);
    for (int i = 0; i < 2; i++) { vec3 b = i == 0 ? uMoonAt : uSunAt; float x = p.x - b.x; x -= 360.0 * floor(x / 360.0 + 0.5);
      float path = exp(-pow(x / (2.2 + down * 0.9), 2.0)) * b.z * (1.0 - 0.75 * fogAmount()) * (i == 0 ? 1.0 : risen()); vec3 k = i == 0 ? uCloudRim : uSunGlow * 1.4;
      sea = mix(sea, k, smoothstep(0.56 - path * 0.16, 0.66, ripple) * path * 0.85 + path * 0.14); }
    float m = fbm(vec2(p.x * 0.09, p.y * 0.55) + vec2(uTime * 0.004, 0.0));
    vec3 mist = mix(mix(uHaze, air, 0.45), uFar, 0.55 * smoothstep(0.35, 0.75, m) * near + 0.12);
    vec3 town = mix(mix(uHaze, air, 0.4), uFar, near * 0.6) + uGlow * 0.3 * uElectric * exp(-down / 2.5);
    vec3 g = sea * (uPlaces.x + uPlaces.w) + mist * uPlaces.z + town * uPlaces.y;
    g = wet(g, fogged(g, p, paint), shutIn() * exp(-down / 9.0)); float t = smoothstep(0.1, -0.12, p.y + (paint.g - 0.5) * 0.12); c = mix(c, g, t); bleed *= 1.0 - t;
  }
  emit(c, bleed, vec3(0.0), 0.0, 0.0);
}`;

/** The painted sky and everything too far to drive to. It travels with the camera but turns with the world. */
export class Sky {
  readonly root = new THREE.Group();
  private places = new THREE.Vector4(1, 0, 0, 0);
  private sheets = { value: null as THREE.Texture | null };
  private painted: THREE.WebGLArrayRenderTarget | null = null;
  private uniforms = { ...shared, tSky: this.sheets, uPlaces: { value: this.places }, uDrop: { value: 16 } };
  private dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private dabs = dabMaterial(this.uniforms, 0);
  private stars = stars(this.dabs);
  private wings = dabMaterial(this.uniforms, 1);
  private birds = birds(this.wings);
  private horizon = makeHorizon(this.uniforms);
  private fresh = true; private last = 0;

  constructor() {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false,
      vertexShader: /* glsl */ `out vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: DOME,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 4; // after the solid world, so only bare sky is painted
    this.dome.onBeforeRender = (renderer) => { if (!this.painted) { this.painted = paintClouds(renderer); this.sheets.value = this.painted.texture; } };
    this.root.add(this.dome, this.stars, this.birds, this.horizon.root);
    for (const o of [this.stars, this.birds, this.horizon.root]) o.traverse((m) => m.layers.set(1)); // too fine or too low to be made out in the wet road
  }
  /** Jump to the new road at once instead of easing. */
  snap(): void { this.fresh = true; }
  /** Per frame, after applyMood. */
  frame(leg: Leg, s: number, at: PlaceMix): void {
    const t = shared.uTime.value, dt = Math.min(0.1, Math.max(0, t - this.last)); this.last = t;
    // The sky is composed for looking down the road, so its middle creeps after the way this leg runs, and only while you're turning, when nobody can tell.
    const D = leg.data, n = leg.count; let sum = 0; for (let i = 0; i < n; i += 40) sum += D[i * 8 + 3]!;
    const want = sum / Math.ceil(n / 40), i = Math.min(n - 1, Math.max(0, Math.round(s / 2))) * 8, turning = Math.abs(D[i + 4]!) * 45, y = shared.uSkyYaw;
    let gap = want - y.value; const step = (0.002 + turning * 0.22) * dt;
    y.value += this.fresh ? gap : Math.max(-step, Math.min(step, gap)); gap = 0; this.fresh = false;
    this.places.set(at.bayshore, at.inner, at.touge, at.coast);
    this.stars.visible = shared.uStars.value > 0.02; this.birds.visible = shared.uSunAt.value.y > -1 && shared.uSunAt.value.x > 0;
    this.horizon.frame(at);
  }
  dispose(): void {
    this.dome.geometry.dispose(); this.dome.material.dispose(); this.dabs.dispose(); this.wings.dispose(); this.stars.geometry.dispose(); this.birds.geometry.dispose(); this.horizon.dispose(); this.painted?.dispose();
  }
}
