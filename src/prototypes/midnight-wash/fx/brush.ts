import * as THREE from 'three';
import { LIGHT, NOISE, shared } from '../paint/materials';

/**
 * Drawings on twos: a shape is redrawn 12 times a second, while the place it's drawn moves every frame.
 *
 * Two ways of laying paint over the scene. Both use premultiplied colour, so one draw call can hold washes and lights.
 *  - `solid` covers what's behind and takes its light away (smoke, spray, marks).
 *  - `light` covers less and tells the painter to let it bleed (trails, sparks, flame).
 * The guide layer blends with its own alpha: 1 wipes the ink lines of whatever is underneath, 0 leaves them alone.
 */
export const TWOS = 12;
export const fxUniforms = { ...shared, uFrame: { value: 0 }, uAspect: { value: 1.78 } };

const made: THREE.Material[] = [];
export function layer(name: string, light: boolean, vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform> = fxUniforms, depthTest = true): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    name, glslVersion: THREE.GLSL3, uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: light ? THREE.OneFactor : THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  made.push(m);
  return m;
}
export function disposeLayers(): void { for (const m of made) m.dispose(); made.length = 0; }

/**
 * Water, smoke and lamp trails hang between you and the car they came off. Drawn at their own depth they'd cover its back and
 * leave its ink lines showing: a see-through car. So they keep their place in the picture but take the depth of the road
 * seen through them: everything standing on that road hides them. `h`: height over the road.
 */
export const BEYOND = /* glsl */ `
uniform vec3 uRoadUp, uRoadAt;
float beyond(vec3 at, float h, vec4 clip) {
  vec3 ray = at - cameraPosition; float eye = h - dot(ray, uRoadUp), k = eye > h + 0.02 ? eye / (eye - h) : 9.0; // eye: the camera's height over the same road
  float z = -clip.w * clamp(k * 0.985 - 0.28 / max(clip.w, 0.1), 0.25, 1.0 + 16.0 / max(clip.w, 0.1)); return -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * clip.w;
}
/** The same for a stroke on the picture itself: the depth of the road at that spot (w = 1), so no car is ever painted over. */
float under(vec2 at) {
  vec3 ray = vec3((at.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (at.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.0) * mat3(viewMatrix);
  float down = -dot(ray, uRoadUp), z = -0.97 * min(dot(cameraPosition - uRoadAt, uRoadUp) / max(down, 0.004), 300.0); return -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z;
}
`;

export const PAINT_OUT = /* glsl */ `
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
/** c: colour, a: how much it covers, wipe: 1 hides the ink lines underneath. */
void lay(vec3 c, float a, float wipe) { oColor = vec4(c * a, a); oGuide = vec4(vec3(0.5, 0.5, 0.0) * wipe, wipe); }
/** Light: covers by a, glows by more than it covers. */
void shine(vec3 c, float a) { oColor = vec4(c * a, a * 0.85); oGuide = vec4(0.0); }
`;

/** How sprites sit in the world: < 10 face you, 10–19 lie along an axis, 20–23 lie flat on the road, 24–29 face you too, 30+ are strokes on the picture itself. */
export const S = {
  PUFF: 0, SPRAY: 1, DROP: 2, CHIP: 3, STAR: 4, BEAM: 5, MOTH: 6, PETAL: 7, HALO: 8, DISC: 9,
  SPARK: 10, FLAME: 11, CONE: 13, FAN: 14, SWISH: 15, DRIP: 16, POUR: 17, PILOT: 18,
  RING: 20, SHEET: 21, POOL: 22, GLASS: 24, BURST: 25, EMBER: 26,
  SPEED: 30, STREAK: 31, BLOT: 33,
} as const;

export const SPRITE_VERT = /* glsl */ `
precision highp float;
in vec4 iAt, iAxis, iCol, iRoad, iLife;
// iAt: where, size · iAxis: which way, kind · iCol: pigment, strength · iRoad: s, d, h, seed · iLife: age 0–1, turn, squash, glow
uniform float uFrame, uAspect;
vec3 vWorld; // where the light is asked for
${LIGHT}${BEYOND}
out vec2 vQ; out vec3 vLit, vShade, vHue; flat out vec4 vInfo; flat out vec2 vTurn; flat out float vKind; out float vAlpha, vFoot;
void main() {
  float kind = floor(iAxis.w + 0.5), size = iAt.w; vec2 q = position.xy; vQ = q; vKind = kind;
  vInfo = vec4(iLife.x, iRoad.w, floor(uFrame + iRoad.w * 7.0), iLife.w); vTurn = vec2(cos(iLife.y), sin(iLife.y)); vHue = iCol.rgb; vAlpha = iCol.a; vFoot = 1.0;
  vec3 toEye = cameraPosition - iAt.xyz; float dist = length(toEye);
  if (kind > 29.5) {
    // iAt: x, y, to x, to y, in halves of the picture's short side · iAxis.x: half width
    bool blot = kind > 32.5; vec2 a = iAt.xy, along = iAt.zw - a, side = normalize(vec2(-along.y, along.x) + 1e-5), p = blot ? a + q * iAxis.x : a + along * (q.y * 0.5 + 0.5) + side * q.x * iAxis.x;
    vInfo.z = floor(uFrame); if (!blot) vQ.y = q.y * 0.5 + 0.5; if (kind < 30.5) vHue *= mix(uAmbUp * 0.8 + uHaze * 0.7 + uLamp * 0.25 * uElectric, uLamp * 0.75, uTunnel * 0.8);
    vLit = vShade = vHue; gl_Position = vec4(uAspect > 1.0 ? vec2(p.x / uAspect, p.y) : vec2(p.x, p.y * uAspect), -1.0, 1.0); if (kind == ${S.STREAK}.0) gl_Position.z = under(gl_Position.xy); return;
  }
  vec3 w;
  if (kind < 9.5 || kind > 23.5) {
    // Never let one puff swallow the picture: it stops growing, thins and goes as it nears the lens, judged by the picture's short side so a phone held upright is no worse off.
    float zoom = max(projectionMatrix[0][0], projectionMatrix[1][1]) / max(dist, 0.1), s = kind == ${S.BURST}.0 ? size : min(size, 0.36 / zoom); if (kind < 1.5) vAlpha *= smoothstep(0.8, 0.36, size * zoom);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    w = iAt.xyz + (kind == ${S.BURST}.0 ? right * q.x + up * q.y : right * q.x * iLife.z + up * q.y / max(iLife.z, 0.3)) * s; if (kind == ${S.BURST}.0) vInfo.w = iLife.z;
    vAlpha *= smoothstep(1.4, 3.4, dist);
  } else if (kind < 19.5) {
    vec3 side = cross(iAxis.xyz, toEye); side /= max(length(side), 1e-4);
    w = iAt.xyz + iAxis.xyz * (q.y * 0.5 + 0.5) + side * q.x * size; if (kind == ${S.FAN}.0) w += uRoadUp * (1.0 - q.y * q.y) * iLife.z; // thrown up, and falling
    vAlpha *= kind == ${S.DRIP}.0 ? smoothstep(5.0, 13.0, dist) : smoothstep(0.7, 1.8, length(cameraPosition - w));
    // Looking back up a headlight's beam it would lie over the whole car: gone by the time you can see the lamps.
    if (kind == ${S.CONE}.0) vAlpha *= 1.0 - smoothstep(-0.45, 0.1, dot(normalize(iAxis.xyz), toEye) / max(dist, 0.1));
  } else {
    vec3 fwd = normalize(iAxis.xyz), side = normalize(cross(fwd, uRoadUp));
    w = iAt.xyz + (fwd * q.y * iLife.z + side * q.x) * size;
  }
  // A glow low over the road is gone by the time its card would be cut off by it.
  if (kind == ${S.HALO}.0 || kind == ${S.DISC}.0) vFoot = (iRoad.z + dot(w - iAt.xyz, uRoadUp)) / max(0.15, min(size * 0.55, iRoad.z * 0.9));
  vec4 v = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * v;
  if (kind == ${S.HALO}.0 && iRoad.z > 4.0) { vec4 at = projectionMatrix * viewMatrix * vec4(iAt.xyz, 1.0); vAlpha *= 1.0 - smoothstep(0.5 - 0.3 * uRush, 1.05 - 0.25 * uRush, at.y / max(at.w, 0.1)); } // a street lamp leaving over the top goes quietly, sooner at speed
  // Dust from a knock stays where it is; so does smoke squeezed against a wall.
  bool ours = kind < 0.5 ? iLife.w > 0.001 && uHalf - abs(iRoad.y) > size * 0.8 : kind < 2.5 || kind == ${S.SHEET}.0 || kind == ${S.FAN}.0 || kind == ${S.POOL}.0 || kind == ${S.SWISH}.0; // air and water never pass in front of a car · a wide sheet would sink into a banked road
  if (ours) gl_Position.z = beyond(w, iRoad.z + dot(w - iAt.xyz, uRoadUp), gl_Position);
  else if ((kind > 23.5 && kind < 25.5) || (iLife.w > 0.0 && (kind == ${S.SPARK}.0 || kind == ${S.CHIP}.0 || kind == ${S.STAR}.0)) || (iLife.w < 0.0 && kind < 0.5)) {
    // The wreck: whatever flies stays on the far side of your car, never over it.
    float z = min(min(v.z + (kind == ${S.BURST}.0 ? 0.5 : 0.0), (viewMatrix * vec4(uRoadAt + uRoadUp * 0.6, 1.0)).z - (kind == ${S.BURST}.0 ? 0.0 : 0.95)), -0.3); gl_Position.z = -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * gl_Position.w;
  } else if (kind < 0.5) { float z = min(v.z + size, -0.3); gl_Position.z = -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * gl_Position.w; } // whole, not sliced by the wall
  if (vAlpha < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vWorld = iAt.xyz; vec3 lamp = lampLight(iRoad.xyz, vec3(0.0, 1.0, 0.0)); lamp /= 1.0 + 0.9 * max(lamp.r, max(lamp.g, lamp.b)); // right under a lamp it warms, never burns out
  // A lit tone that takes the lamp's colour and a shade tone that keeps the night's.
  float sky = dot(uAmbUp, vec3(0.34));
  vLit = hazed(iCol.rgb * (mix(uAmbUp, vec3(sky), 0.5) * 1.05 + uKey * 0.34 + lamp * 0.62) + vec3(0.9, 0.13, 0.08) * iLife.w * iLife.w * 0.26 * uElectric, dist);
  vShade = hazed(iCol.rgb * (uAmbUp * 0.62 + uAmbDown * 0.12 + lamp * 0.14) * vec3(0.72, 0.8, 1.15) + vec3(0.6, 0.05, 0.09) * iLife.w * iLife.w * 0.24 * uElectric, dist);
}`;

/** Ink let go in water, q in -1…1: how much ink (x) and how dense (y). It unfurls in veils and threads, slows, and thins away. */
export const BLOOM = /* glsl */ `
vec2 inkBloom(vec2 q, float seed, float t) {
  float r = length(q); if (r > 1.0) return vec2(0.0);
  float open = 1.0 - pw(1.0 - min(1.0, t * 1.15), 3.0); vec2 o = vec2(seed * 37.0, seed * 19.0), p = q * 1.5 / (0.55 + 0.45 * open) + o;
  // The water turns it over on itself, twice.
  vec2 a = vec2(vnoise(p + vec2(0.0, t * 0.5)), vnoise(p + vec2(5.2, 1.3))) - 0.5, b = vec2(vnoise(p * 1.7 + 3.2 * a + vec2(1.7, 9.2) - t * 0.4), vnoise(p * 1.7 + 3.2 * a + vec2(8.3, 2.8))) - 0.5;
  float n = fbm(p * 1.4 + 2.0 * b), inside = mix(0.12, 0.98, open) - length(q + b * 0.6 * open);
  float body = smoothstep(0.0, mix(0.2, 0.62, open), inside), vein = 1.0 - smoothstep(0.0, 0.12, abs(n - 0.5)), veil = smoothstep(0.28, 0.74, n), front = smoothstep(0.0, 0.06, inside) * smoothstep(0.2, 0.05, inside);
  float ink = max(body * (0.1 + 0.66 * veil + 0.16 * vein), front * 0.3 * veil) * smoothstep(1.0, 0.7, r) * (1.0 - smoothstep(0.45, 1.0, t + (0.5 - n) * 0.35));
  return vec2(ink, veil * body);
}
`;

const SHAPES = /* glsl */ `
/** A cel cloud: uneven billows round a middle, each with smaller ones along its edge. Negative inside. */
float cloud(vec2 q, float seed, float frame, vec2 turn) {
  q = mat2(turn.x, turn.y, -turn.y, turn.x) * q;
  const float n = 5.0, w = 6.2832 / n; float a = atan(q.y, q.x + 1e-6) + 3.1416, k = floor(a / w), f = fract(a / w), d = length(q * vec2(1.0, 1.0 + 0.3 * hash(vec2(seed, 7.0)))) - 0.46;
  for (int i = 0; i < 2; i++) {
    float id = mod(k + (i == 0 ? 0.0 : (f > 0.5 ? 1.0 : -1.0)), n), h = hash(vec2(id * 3.7 + 1.0, seed * 91.0)), h2 = hash(vec2(id + 11.0, seed * 57.0 + frame));
    float m = (id + 0.5 + (h - 0.5) * 0.9) * w - 3.1416; vec2 c = q - vec2(cos(m), sin(m)) * (0.32 + 0.2 * hash(vec2(seed * 33.0, id)) + 0.02 * h2);
    float e = length(c) - (0.15 + 0.23 * h) - 0.022 * abs(sin(atan(c.y, c.x + 1e-6) * 2.0 + h * 9.0)), s = clamp(0.5 + 0.5 * (d - e) / 0.045, 0.0, 1.0); d = mix(d, e, s) - 0.045 * s * (1.0 - s); // billows run into each other
  }
  return d;
}
`;

export const SOLID_FRAG = /* glsl */ `
precision highp float;
in vec2 vQ; in vec3 vLit, vShade, vHue; flat in vec4 vInfo; flat in vec2 vTurn; flat in float vKind; in float vAlpha;
${NOISE}${PAINT_OUT}${SHAPES}${BLOOM}
void main() {
  vec2 q = vQ; float t = vInfo.x, seed = vInfo.y, fr = vInfo.z; int k = int(vKind + 0.5);
  if (k == ${S.SPEED}) {
    float y = q.y, w = pw(y, 0.6) * (1.0 - 0.25 * y), d = abs(q.x) / max(w, 0.01); if (d > 1.0) discard;
    float dry = vnoise(vec2(q.x * 5.0 + seed * 80.0, y * 0.8)) * 0.6 + vnoise(vec2(q.x * 13.0 + seed * 20.0, y * 2.6)) * 0.4;
    float a = smoothstep(-0.03, 0.03, dry - 0.62 + 0.26 * y) * vAlpha * smoothstep(0.0, 0.35, y); if (a < 0.01) discard; lay(vHue, a, 0.0);
  } else if (k == ${S.STREAK}) {
    // A dry brush whipped past: it lands heavy, then the hairs part.
    float y = q.y, s = abs(seed), bow = q.x + (y - y * y) * 1.1 * sign(seed), w = 0.5 * pw(y, 0.7) * (1.0 - 0.6 * smoothstep(0.75, 1.0, y)), d = abs(bow) / max(w, 0.01); if (d > 1.0) discard;
    float hair = vnoise(vec2(bow * 11.0 + s * 70.0, y * 2.2)) * 0.5 + vnoise(vec2(bow * 27.0 + s * 30.0, y * 5.0)) * 0.3 + vnoise(vec2(y * 9.0, s * 50.0)) * 0.2, over = hair - 0.44 - 0.22 * d * d - 0.12 * (1.0 - y) - t * 0.45, e = 0.04 + fwidth(over);
    float a = smoothstep(-e, e, over) * smoothstep(1.0, 0.7, d) * vAlpha * smoothstep(0.0, 0.2, y) * (1.0 - t) * (1.0 - t); if (a < 0.01) discard;
    lay(vHue, a, 0.0);
  } else if (k == ${S.BLOT}) {
    vec2 ink = inkBloom(q, seed, t); if (ink.x < 0.01) discard; lay(vHue * mix(1.1, 0.55, ink.y), ink.x * vAlpha, 0.0);
  } else if (k == ${S.PUFF}) {
    if (dot(q, q) > 1.0) discard;
    // One big soft body with a clean edge on the side the light comes from; underneath it melts into the night.
    float n = vnoise(q * 1.7 + seed * 40.0), d = cloud(q, seed, fr, vTurn) + (vnoise(q * 4.0 + seed * 13.0 + fr * 0.7) - 0.5) * 0.05; if (d > 0.0) discard;
    float lit = clamp(0.5 + q.y * 0.62 + q.x * 0.12, 0.0, 1.0), soft = mix(0.42, 0.02 + fwidth(d), smoothstep(0.5, 0.76, lit + (n - 0.5) * 0.5));
    float edge = smoothstep(0.0, soft, -d), roll = cloud((q - vec2(0.12 - 0.3 * hash(vec2(seed, 3.0)), -0.3)) * 1.35, seed + 0.31, fr, vTurn.yx);
    // Two tones, laid wet: the lit crown, and the fold of a nearer billow lost and found below it.
    float shade = max(smoothstep(0.72, 0.36, lit + (n - 0.5) * 0.5), smoothstep(0.3, 0.0, roll) * smoothstep(-0.03, 0.01, roll) * 0.75);
    float gone = smoothstep(-0.16, 0.16, n - (t * 1.7 - 0.62)), a = vAlpha * edge * gone * mix(0.92, 0.3, smoothstep(0.05, 0.75, t));
    if (a < 0.01) discard;
    lay(mix(vLit, vShade, shade * 0.9), a, smoothstep(0.4, 0.85, a));
  } else if (k == ${S.SPRAY}) {
    // Water beaten to mist: a dry brush scrubbed sideways, so the road shows through it everywhere.
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float r = length(q), n = vnoise(vec2(p.x * 1.3 + seed * 50.0, p.y * 5.0 + fr * 0.2)) * 0.55 + vnoise(vec2(p.x * 3.1 + seed * 20.0, p.y * 13.0 - fr * 0.3)) * 0.45;
    float a = smoothstep(0.42 + 0.3 * r + 0.22 * t, 0.72 + 0.2 * r + 0.2 * t, n + 0.12) * smoothstep(1.0, 0.45, r);
    a *= vAlpha * 0.6 * (1.0 - smoothstep(0.35, 1.0, t)); if (a < 0.008) discard;
    lay(mix(vShade, vLit, smoothstep(0.45, 0.8, n)), a, 0.0);
  } else if (k == ${S.FAN}) {
    // Water flung off a tyre: bristles that start together at the tread, part, and lift off the paper.
    float y = q.y * 0.5 + 0.5, x = q.x / (0.2 + 0.8 * pw(y, 0.8)); if (abs(x) > 1.0) discard;
    float n = vnoise(vec2(x * 4.0 + seed * 40.0, y * 1.3 - fr * 0.41)) * 0.5 + vnoise(vec2(x * 11.0 + seed * 17.0, y * 3.4 - fr * 0.83)) * 0.5;
    float th = 0.2 + 0.34 * y + 0.22 * x * x, a = smoothstep(th, th + 0.24 + fwidth(n), n) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.45, 1.0, y + (n - 0.5) * 0.4));
    a *= vAlpha; if (a < 0.01) discard; lay(mix(vShade, vLit * 1.1, smoothstep(th + 0.05, th + 0.3, n)), a, 0.0);
  } else if (k == ${S.DROP}) {
    // A fleck of water, no more than a touch of the brush.
    float r = length(q * vec2(1.0, 0.62) + vec2(0.0, 0.18 * q.x)); lay(vLit, vAlpha * 0.6 * smoothstep(0.62, 0.3, r) * (1.0 - smoothstep(0.5, 1.0, t)), 0.0);
  } else if (k == ${S.DRIP}) {
    // Water strung off an edge: threads that hang, stretch and part, thin at both ends, only as bright as the light they fall through.
    float y = q.y * 0.5 + 0.5, run = y * 2.4 - fr * 0.42 + seed * 17.0, bead = fract(run), id = floor(run), long_ = 0.35 + 0.55 * hash(vec2(id, seed * 31.0)), u = bead / long_; if (u > 1.0) discard;
    float w = 0.7 * pw(sin(3.1416 * pw(u, 0.7)), 1.3), e = fwidth(q.x), a = smoothstep(w + e, max(w - 0.35 - e, 0.0), abs(q.x)) * smoothstep(0.0, 0.2, u) * smoothstep(1.0, 0.6, u) * vAlpha * 0.5 * (1.0 - y * 0.6); if (a < 0.01) discard;
    lay(vLit, a, 0.0);
  } else if (k == ${S.PETAL}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float flip = 0.3 + 0.7 * abs(sin(fr * 0.5 + seed * 20.0)); p.x /= flip;
    float edge = abs(p.x) - 0.62 * sqrt(max(0.0, 1.0 - p.y * p.y)) * (0.75 + 0.35 * p.y) + 0.5 * max(0.0, p.y - 0.72) * smoothstep(0.22, 0.0, abs(p.x)); if (edge > 0.0) discard;
    lay(mix(vShade, vLit, step(p.x * 0.4 - 0.1, p.y * 0.3 + 0.1)), vAlpha * (1.0 - smoothstep(0.7, 1.0, t)), 0.0);
  } else if (k == ${S.CHIP}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float flip = 0.25 + 0.75 * abs(sin(fr * 1.7 + seed * 20.0));
    if (abs(p.x) + abs(p.y) / flip * 0.7 > 0.8 + 0.2 * p.x) discard;
    lay(mix(vShade, vLit, step(0.5, flip)), vAlpha * (1.0 - smoothstep(0.8, 1.0, t)), 0.0);
  } else if (k == ${S.GLASS}) {
    // A splinter: three straight cuts, turning over as it goes. It's nearly nothing until a face catches the light.
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float spin = seed * 20.0 + t * (5.0 + 9.0 * hash(vec2(seed, 4.0))), flip = abs(sin(spin)); p.x /= 0.22 + 0.78 * flip;
    float cut_ = 0.0; for (int i = 0; i < 3; i++) { float a = (float(i) + 0.55 * hash(vec2(seed * 31.0, float(i)))) * 2.0944; cut_ = max(cut_, dot(p, vec2(cos(a), sin(a))) / (0.26 + 0.24 * hash(vec2(float(i) + 3.0, seed * 17.0)))); }
    if (cut_ > 1.0) discard; float shine_ = smoothstep(0.72, 0.8, flip), rim = smoothstep(0.62, 0.72, cut_);
    lay(mix(vLit * 0.8 + vHue * 0.12, vLit + vHue * 0.75, max(shine_, rim * 0.6)), vAlpha * mix(0.55, 0.95, max(shine_, rim)) * (1.0 - smoothstep(0.8, 1.0, t)), max(shine_, rim) * 0.8);
  } else if (k == ${S.BURST}) {
    // The blow: a loaded brush struck down hard. Strokes leave the point of contact, heavy at the root, and the hairs part as they run dry. vTurn: which way it's thrown, vInfo.w: how much more that way.
    float r = length(q); if (r > 1.0) discard; const float n = 19.0; float a = atan(q.y, q.x + 1e-6) / 6.2832 + 0.5, k0 = floor(a * n), best = 0.0, tone = 0.0, e = 0.05 + fwidth(r) * 4.0;
    for (int i = -2; i < 3; i++) {
      float id = mod(k0 + float(i), n), h = hash(vec2(id * 1.7, seed * 53.0)), h2 = hash(vec2(id + 40.0, seed * 29.0)), h3 = hash(vec2(id + 9.0, seed * 71.0)), at = (id + 0.5 + (h2 - 0.5) * 1.7) / n, off = (fract(a - at + 0.5) - 0.5) * 6.2832; if (abs(off) > 0.9 || h3 < 0.12) continue;
      vec2 way = -vec2(cos(at * 6.2832), sin(at * 6.2832)); float to = 0.5 + 0.5 * dot(way, vTurn), far = (0.34 + 0.6 * h * h) * mix(1.0, 0.24 + 0.86 * to * to, vInfo.w) * min(1.0, 0.72 + t * 3.4), along = r * cos(off), over_ = r * sin(off) + (h2 - 0.5) * 0.22 * along * along;
      float root = mix(0.05 + 0.13 * h3, far, smoothstep(0.3, 1.0, t)), u = (along - root) / max(far - root, 0.02), wide = 0.02 + 0.05 * h3 * h3;
      // What the brush flicks off its tip.
      for (int j = 0; j < 2; j++) { float c = far * (1.1 + 0.16 * float(j) + 0.12 * h3), dot_ = length(vec2(along - c, (over_ - (h - 0.5) * 0.03) * 1.5)) / (wide * (0.34 - 0.13 * float(j))); if (h > 0.35 && dot_ < 1.0 && c < 0.97) { float ink = smoothstep(1.0, 0.6, dot_); if (ink > best) { best = ink; tone = 0.6; } } }
      if (u < 0.0 || u > 1.0) continue;
      float x = over_ / (wide * (0.2 + 0.8 * pw(sin(3.1416 * pw(u, 0.5)), 0.7)) * (1.0 - 0.6 * u * u)); if (abs(x) > 1.0) continue;
      float hair = vnoise(vec2(x * 3.6 + id * 9.0, along * 5.0)) * 0.6 + vnoise(vec2(x * 9.0 + id * 5.0, along * 14.0)) * 0.4, dry = hair + 0.3 - 0.62 * u * u - 0.5 * t - 0.16 * x * x + 0.25 * smoothstep(0.35, 0.05, u);
      float ink = smoothstep(-e, e, dry - 0.08) * smoothstep(1.0, 0.7, abs(x)); if (ink > best) { best = ink; tone = clamp(0.55 * abs(x) + 0.6 * smoothstep(0.75, 0.35, hair), 0.0, 1.0); }
    }
    float a2 = best * vAlpha * (1.0 - smoothstep(0.6, 1.0, t)); if (a2 < 0.01) discard; lay(vHue * mix(vec3(1.0), vec3(0.6, 0.46, 0.5), tone), a2, a2);
  } else if (k == ${S.RING}) {
    // Rain landing: a couple of short arcs, gone as soon as seen.
    float r = length(q), e = mix(0.3, 0.9, sqrt(floor(t * 4.0) / 4.0 + 0.1)), w = 0.1 + fwidth(r), turn = atan(q.y, q.x + 1e-6);
    float a = smoothstep(w, 0.0, abs(r - e)) * smoothstep(0.5, 0.62, vnoise(vec2(turn * 1.3 + 7.0, seed * 40.0))) + smoothstep(0.3, 0.1, r) * step(t, 0.25);
    a *= vAlpha * (1.0 - t); if (a < 0.02) discard; lay(vLit * 1.15, a, 0.0);
  } else {
    // SHEET: ink opening on the wet road.
    vec2 ink = inkBloom(q, seed, t); if (ink.x < 0.01) discard; lay(vHue * mix(1.0, 0.6, ink.y), ink.x * vAlpha, 0.0);
  }
}`;

export const LIGHT_FRAG = /* glsl */ `
precision highp float;
in vec2 vQ; in vec3 vLit, vShade, vHue; flat in vec4 vInfo; flat in vec2 vTurn; flat in float vKind; in float vAlpha, vFoot;
${NOISE}${PAINT_OUT}
void main() {
  vec2 q = vQ; float t = vInfo.x, seed = vInfo.y, fr = vInfo.z, y = q.y * 0.5 + 0.5; int k = int(vKind + 0.5);
  if (k == ${S.SPARK}) {
    // One hot stroke: pressed at the head, lifted at the tail.
    float w = pw(y, 0.7) * (1.0 - smoothstep(0.9, 1.0, y)) * (0.8 + 0.3 * vnoise(vec2(y * 6.0, seed * 50.0 + fr))), d = abs(q.x) / max(w, 0.01);
    if (d > 1.0) discard;
    vec3 c = mix(vHue, vHue.b > vHue.r ? vec3(0.95, 1.05, 1.2) : vec3(1.0, 0.9, 0.62) * 2.3, step(d, 0.55) * step(t, 0.72));
    shine(c, vAlpha);
  } else if (k == ${S.FLAME}) {
    // Cel flame: three flat tones inside one another, tongues redrawn on twos.
    float lick = (vnoise(vec2(y * 3.4 - fr * 1.9, seed * 20.0)) - 0.5) * y * 0.9, tear = vnoise(vec2(q.x * 4.0 + fr * 3.0, y * 2.0 - fr * 2.7)) * 0.42;
    float body = pw(sin(3.1416 * pw(clamp(y * 0.94 + 0.05, 0.0, 1.0), 0.55)), 0.75), d = abs(q.x + lick) / max(body, 0.02) + tear * y;
    if (d > 1.0) discard;
    vec3 c = d < 0.34 - y * 0.12 ? vec3(1.0, 0.95, 0.8) * 2.6 : d < 0.68 - y * 0.2 ? vec3(1.0, 0.62, 0.16) * 1.9 : vHue;
    shine(c, vAlpha);
  } else if (k == ${S.PILOT}) {
    // Gas alight at the lip of the pipe: a ragged little crown of blue tongues, each with its own pale heart. t: how much is left of it.
    float a = 0.0; vec3 c = vec3(0.0); float flat_ = 0.0;
    for (int i = 0; i < 3; i++) {
      float f = float(i) - 1.0, h = hash(vec2(f + 5.0, seed * 37.0 + fr)), tall = (i == 1 ? 1.0 : 0.5 + 0.38 * h) * (0.72 + 0.28 * hash(vec2(fr, f + seed * 9.0))), u = y / tall; if (u > 1.0) continue;
      float x = q.x - f * (0.34 + 0.16 * u) - (vnoise(vec2(y * 4.0 - fr * 1.7, seed * 20.0 + f * 7.0)) - 0.5) * u * 0.8, w = 0.4 * pw(sin(3.1416 * pw(0.1 + 0.9 * u, 0.5)), 0.8) + 0.02, d = abs(x) / w; if (d > 1.0) continue;
      float heart = step(d, 0.5 - 0.34 * u); if (heart + 0.5 > flat_) { flat_ = heart + 0.5; c = heart > 0.5 ? vec3(0.9, 1.05, 1.2) * 2.3 : mix(vec3(0.16, 0.5, 1.7), vec3(0.3, 0.2, 1.3), u); a = heart > 0.5 ? 1.0 : 0.85; }
    }
    if (a < 0.01) discard; shine(c, a * vAlpha);
  } else if (k == ${S.EMBER}) {
    // The pipe's own end, too hot to look at: a white ring going orange, in a small soft glow.
    float r = length(q), n = vnoise(q * 3.0 + seed * 9.0 + fr * 0.5), ring = smoothstep(0.34, 0.3, r), core = smoothstep(0.24, 0.2, r + (n - 0.5) * 0.05), glow = pw(smoothstep(1.0, 0.25, r), 2.2) * (0.3 + 0.2 * n);
    vec3 c = mix(vHue, vec3(1.0, 0.86, 0.6) * 2.4, core); float g = max(ring, glow) * vAlpha; if (g < 0.01) discard; oColor = vec4(c * g, max(ring * 0.9, glow * 0.25) * vAlpha); oGuide = vec4(0.0);
  } else if (k == ${S.POOL}) {
    // A light lying on the road: two flat washes with soft, uneven edges, redrawn on twos.
    float r = length(q) + (vnoise(q * 2.3 + seed * 20.0 + fr * 0.3) - 0.5) * 0.3, g = (0.5 * smoothstep(0.7, 0.15, r) + 0.24 * smoothstep(1.0, 0.5, r)) * smoothstep(1.0, 0.8, length(q)) * vAlpha; if (g < 0.006) discard; oColor = vec4(vHue * g, g * 0.25); oGuide = vec4(0.0);
  } else if (k == ${S.STAR}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float a = atan(p.y, p.x + 1e-6), r = length(p), n = 9.0, id = floor((a + 3.1416) / 6.2832 * n), f = abs(fract((a + 3.1416) / 6.2832 * n) - 0.5) * 2.0;
    float len = 0.38 + 0.62 * hash(vec2(id, floor(seed * 90.0) + fr)), e = mix(len, 0.24, pw(f, 0.55)); if (r > e) discard;
    shine(r < e * 0.55 ? vec3(1.0, 0.96, 0.84) * 2.4 : vHue, vAlpha);
  } else if (k == ${S.BEAM}) {
    // High beams catching glass: a disc of bare paper, a wash of light round it, four brushed arms.
    float r = length(q), n = vnoise(q * 3.0 + seed * 9.0 + fr * 0.7), ax = abs(q.x), ay = abs(q.y);
    float arm = step(ay, 0.055 * (1.0 - ax) * (0.6 + 0.8 * vnoise(vec2(q.x * 7.0, fr)))) + step(ax, 0.045 * (1.0 - ay * 1.5) * (0.6 + 0.8 * vnoise(vec2(q.y * 7.0, fr + 5.0))));
    float disc = step(r, 0.17 + 0.05 * n), wash = 0.55 * step(r, 0.36 + 0.2 * n) + 0.25 * smoothstep(0.95, 0.4, r + (n - 0.5) * 0.4), g = min(1.0, max(disc, arm) + wash * 0.8);
    if (g < 0.02) discard; shine(mix(vHue, vec3(1.0, 0.96, 0.86) * 2.2, min(1.0, disc + arm)), g * vAlpha);
  } else if (k == ${S.HALO}) {
    // Wet air round a lamp: light that thins to nothing long before the sprite ends, strongest just under the shade, and the rain it catches. t: how much rain.
    float r2 = dot(q, q), low = smoothstep(0.12, -0.3, q.y); if (r2 > 1.0) discard; vec2 e = q * vec2(1.0, q.y < 0.0 ? 0.8 : 1.15);
    float d2 = dot(e, e), n = vnoise(q * 2.2 + seed * 30.0 + fr * 0.03), rest = (1.0 - r2) * (1.0 - r2);
    float glow = (0.34 * exp(-16.0 * d2) + 0.2 * exp(-4.5 * d2) * (0.7 + 0.6 * n)) * (0.7 + 0.5 * low) * rest;
    float g = glow * vAlpha * smoothstep(0.0, 1.0, vFoot); if (g < 0.002) discard; oColor = vec4(vHue * g, g * 0.2); oGuide = vec4(0.0);
  } else if (k == ${S.DISC}) {
    // A lamp in fog: a disc of lit paper with a paler one inside it, the lamp itself a dot.
    float r = length(q) + (vnoise(q * 2.5 + seed * 20.0) - 0.5) * 0.06, g = (0.17 * smoothstep(1.0, 0.72, r) + 0.24 * smoothstep(0.6, 0.34, r) + 0.9 * smoothstep(0.2, 0.08, r)) * vAlpha * smoothstep(0.0, 1.0, vFoot);
    if (g < 0.003) discard; oColor = vec4(mix(vHue, vHue * vec3(1.5, 4.0, 3.0), smoothstep(0.2, 0.05, r)) * g, g * 0.5); oGuide = vec4(0.0);
  } else if (k == ${S.POUR}) {
    // Rain in the light of a lamp: curtains of fine slanting strokes, thick and thin by turns, that only show where the light falls. t: how hard it rains.
    float w = 0.12 + 0.88 * pw(y, 0.8), x = q.x / w; if (abs(x) > 1.0) discard; float px = fwidth(q.x);
    float sheet = smoothstep(0.34, 0.72, vnoise(vec2(q.x * 2.1 + seed * 30.0 - fr * 0.05, y * 0.9 + fr * 0.03)) + 0.12), light = exp(-2.6 * x * x) * exp(-2.3 * y) * smoothstep(0.0, 0.07, y), g = 0.0;
    for (int i = 0; i < 2; i++) {
      float many = i == 0 ? 17.0 : 31.0, u = q.x * many + float(i) * 3.3, id = floor(u), h = hash(vec2(id, seed * 90.0 + float(i))), ph = fract(y * (2.2 + h * 1.6) - fr * (0.36 + 0.1 * h) + h * 9.0), thin = 0.07 + px * many * 0.6;
      g += step(0.35, h) * smoothstep(thin, 0.0, abs(fract(u) - 0.5)) * min(1.0, 0.14 / thin) * smoothstep(0.0, 0.08, ph) * smoothstep(0.46, 0.2, ph) * (i == 0 ? 1.0 : 0.6);
    }
    float a = (g * 0.85 + 0.07) * sheet * light * t * vAlpha; if (a < 0.004) discard; oColor = vec4(vHue * a, a * 0.25); oGuide = vec4(0.0);
  } else if (k == ${S.CONE}) {
    // A headlight seen in wet air: a pale wash with no edge.
    float w = 0.1 + 0.9 * y, d = abs(q.x) / w; if (d > 1.0) discard;
    float n = vnoise(vec2(q.x * 2.0 + seed * 30.0, y * 5.0 - fr * 0.25)), a = (1.0 - y) * (1.0 - y) * (0.7 + n * 0.7) * pw(smoothstep(1.0, 0.0, d), 1.4) * smoothstep(0.0, 0.06, y) * vAlpha;
    oColor = vec4(vHue * a, a * 0.35); oGuide = vec4(0.0);
  } else if (k == ${S.SWISH}) {
    // Dry brush pulled hard: bristles part towards the tail.
    float bow = q.x - (y * y - y) * 1.4 * (seed > 0.5 ? 1.0 : -1.0), w = 0.5 * pw(sin(3.1416 * pw(y, 0.65)), 0.7), d = abs(bow) / max(w, 0.01); if (d > 1.0) discard;
    float bristle = vnoise(vec2(bow * 15.0 + seed * 70.0, y * 2.6)) * 0.6 + vnoise(vec2(bow * 34.0 + seed * 30.0, y * 7.0)) * 0.4, a = smoothstep(-0.06, 0.06, bristle - 0.36 - 0.34 * abs(y - 0.4) - t * 0.45) * smoothstep(1.0, 0.6, d) * (1.0 - t) * vAlpha;
    if (a < 0.01) discard; oColor = vec4(vHue * a, a * 0.75); oGuide = vec4(0.0);
  } else {
    // MOTH: two wings, up or down.
    float up = mod(fr, 2.0) < 0.5 ? 0.9 : 0.25; vec2 p = vec2(abs(q.x), q.y - abs(q.x) * up);
    if (length(p * vec2(1.0, 1.9) - vec2(0.42, 0.0)) > 0.46) discard; shine(vHue, vAlpha);
  }
}`;
