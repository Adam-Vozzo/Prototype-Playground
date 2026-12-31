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
uniform vec3 uRoadUp;
float beyond(vec3 at, float h, vec4 clip) {
  vec3 ray = at - cameraPosition; float eye = h - dot(ray, uRoadUp), k = eye > h + 0.02 ? eye / (eye - h) : 9.0; // eye: the camera's height over the same road
  float z = -clip.w * clamp(k * 0.985 - 0.28 / max(clip.w, 0.1), 0.25, 1.0 + 16.0 / max(clip.w, 0.1)); return -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * clip.w;
}
`;

export const PAINT_OUT = /* glsl */ `
layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
/** c: colour, a: how much it covers, wipe: 1 hides the ink lines underneath. */
void lay(vec3 c, float a, float wipe) { oColor = vec4(c * a, a); oGuide = vec4(vec3(0.5, 0.5, 0.0) * wipe, wipe); }
/** Light: covers by a, glows by more than it covers. */
void shine(vec3 c, float a) { oColor = vec4(c * a, a * 0.85); oGuide = vec4(0.0); }
`;

/** How sprites sit in the world: < 10 face you, 10–19 lie along an axis, 20–29 lie flat on the road, 30+ are strokes on the picture itself. */
export const S = {
  PUFF: 0, SPRAY: 1, DROP: 2, CHIP: 3, STAR: 4, BEAM: 5, MOTH: 6, PETAL: 7, HALO: 8,
  SPARK: 10, FLAME: 11, AIR: 12, CONE: 13, ROOST: 14, SWISH: 15, DRIP: 16,
  RING: 20, SHEET: 21,
  SPEED: 30, STREAK: 31, BLOT: 33,
} as const;

export const SPRITE_VERT = /* glsl */ `
precision highp float;
in vec4 iAt, iAxis, iCol, iRoad, iLife;
// iAt: where, size · iAxis: which way, kind · iCol: pigment, strength · iRoad: s, d, h, seed · iLife: age 0–1, turn, squash, glow
uniform float uFrame, uAspect;
${LIGHT}${BEYOND}
out vec2 vQ; out vec3 vLit, vShade, vHue; flat out vec4 vInfo; flat out vec2 vTurn; flat out float vKind; out float vAlpha;
void main() {
  float kind = floor(iAxis.w + 0.5), size = iAt.w; vec2 q = position.xy; vQ = q; vKind = kind;
  vInfo = vec4(iLife.x, iRoad.w, floor(uFrame + iRoad.w * 7.0), iLife.w); vTurn = vec2(cos(iLife.y), sin(iLife.y)); vHue = iCol.rgb; vAlpha = iCol.a;
  vec3 toEye = cameraPosition - iAt.xyz; float dist = length(toEye);
  if (kind > 29.5) {
    // iAt: x, y, to x, to y, in halves of the picture's short side · iAxis.x: half width
    bool blot = kind > 32.5; vec2 a = iAt.xy, along = iAt.zw - a, side = normalize(vec2(-along.y, along.x) + 1e-5), p = blot ? a + q * iAxis.x : a + along * (q.y * 0.5 + 0.5) + side * q.x * iAxis.x;
    vInfo.z = floor(uFrame); if (!blot) vQ.y = q.y * 0.5 + 0.5; if (kind < 30.5) vHue *= mix(uAmbUp * 0.8 + uHaze * 0.7 + uLamp * 0.25 * uElectric, uLamp * 0.75, uTunnel * 0.8);
    vLit = vShade = vHue; gl_Position = vec4(uAspect > 1.0 ? vec2(p.x / uAspect, p.y) : vec2(p.x, p.y * uAspect), -1.0, 1.0); return;
  }
  vec3 w;
  if (kind < 9.5) {
    // Never let one puff swallow the picture: it stops growing, thins and goes as it nears the lens, judged by the picture's short side so a phone held upright is no worse off.
    float zoom = max(projectionMatrix[0][0], projectionMatrix[1][1]) / max(dist, 0.1), s = min(size, 0.36 / zoom); if (kind < 1.5) vAlpha *= smoothstep(0.8, 0.36, size * zoom);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    w = iAt.xyz + (right * q.x * iLife.z + up * q.y / max(iLife.z, 0.3)) * s;
    vAlpha *= smoothstep(1.4, 3.4, dist);
  } else if (kind < 19.5) {
    vec3 side = cross(iAxis.xyz, toEye); side /= max(length(side), 1e-4);
    w = iAt.xyz + iAxis.xyz * (q.y * 0.5 + 0.5) + side * q.x * size;
    vAlpha *= smoothstep(0.7, 1.8, length(cameraPosition - w));
  } else {
    vec3 fwd = normalize(iAxis.xyz), side = normalize(cross(fwd, uRoadUp));
    w = iAt.xyz + (fwd * q.y * iLife.z + side * q.x) * size;
  }
  vec4 v = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * v;
  // Dust from a knock stays where it is; so does smoke squeezed against a wall.
  bool ours = kind < 0.5 ? iLife.w > 0.001 && uHalf - abs(iRoad.y) > size * 0.8 : kind < 2.5 || kind == ${S.ROOST}.0 || kind == ${S.SHEET}.0; // a wide sheet would sink into a banked road
  if (ours) gl_Position.z = beyond(w, iRoad.z + dot(w - iAt.xyz, uRoadUp), gl_Position);
  else if (kind < 0.5) { float z = min(v.z + size, -0.3); gl_Position.z = -(projectionMatrix[2][2] * z + projectionMatrix[3][2]) / z * gl_Position.w; } // whole, not sliced by the wall
  if (vAlpha < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vec3 lamp = lampLight(iRoad.xyz, vec3(0.0, 1.0, 0.0)); lamp /= 1.0 + 0.9 * max(lamp.r, max(lamp.g, lamp.b)); // right under a lamp it warms, never burns out
  // A lit tone that takes the lamp's colour and a shade tone that keeps the night's.
  float sky = dot(uAmbUp, vec3(0.34));
  vLit = hazed(iCol.rgb * (mix(uAmbUp, vec3(sky), 0.5) * 1.05 + uKey * 0.34 + lamp * 0.62) + vec3(0.9, 0.13, 0.08) * iLife.w * iLife.w * 0.26 * uElectric, dist);
  vShade = hazed(iCol.rgb * (uAmbUp * 0.62 + uAmbDown * 0.12 + lamp * 0.14) * vec3(0.72, 0.8, 1.15) + vec3(0.6, 0.05, 0.09) * iLife.w * iLife.w * 0.24 * uElectric, dist);
}`;

/** Ink let go in water, q in -1…1: how much ink (x) and how dense (y). It unfurls in veils and threads, slows, and thins away. */
export const BLOOM = /* glsl */ `
vec2 inkBloom(vec2 q, float seed, float t) {
  float r = length(q); if (r > 1.0) return vec2(0.0);
  float open = 1.0 - pow(1.0 - min(1.0, t * 1.15), 3.0); vec2 o = vec2(seed * 37.0, seed * 19.0), p = q * 1.5 / (0.55 + 0.45 * open) + o;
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
  const float n = 5.0, w = 6.2832 / n; float a = atan(q.y, q.x) + 3.1416, k = floor(a / w), f = fract(a / w), d = length(q) - 0.5;
  for (int i = 0; i < 2; i++) {
    float id = mod(k + (i == 0 ? 0.0 : (f > 0.5 ? 1.0 : -1.0)), n), h = hash(vec2(id * 3.7 + 1.0, seed * 91.0)), h2 = hash(vec2(id + 11.0, seed * 57.0 + frame));
    float m = (id + 0.5 + (h - 0.5) * 0.7) * w - 3.1416; vec2 c = q - vec2(cos(m), sin(m)) * (0.3 + 0.22 * hash(vec2(seed * 33.0, id)) + 0.03 * h2);
    d = min(d, length(c) - (0.22 + 0.2 * h) - 0.045 * sqrt(abs(sin(atan(c.y, c.x) * 2.5 + h * 9.0 + h2 * 0.5))));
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
    float y = q.y, w = pow(y, 0.6) * (1.0 - 0.25 * y), d = abs(q.x) / max(w, 0.01); if (d > 1.0) discard;
    float dry = vnoise(vec2(q.x * 5.0 + seed * 80.0, y * 0.8)) * 0.6 + vnoise(vec2(q.x * 13.0 + seed * 20.0, y * 2.6)) * 0.4;
    float a = smoothstep(-0.03, 0.03, dry - 0.62 + 0.26 * y) * vAlpha * smoothstep(0.0, 0.35, y); if (a < 0.01) discard; lay(vHue, a, 0.0);
  } else if (k == ${S.STREAK}) {
    // A dry brush whipped past: it lands heavy, then the hairs part.
    float y = q.y, s = abs(seed), bow = q.x + (y - y * y) * 1.1 * sign(seed), w = 0.5 * pow(y, 0.7) * (1.0 - 0.6 * smoothstep(0.75, 1.0, y)), d = abs(bow) / max(w, 0.01); if (d > 1.0) discard;
    float hair = vnoise(vec2(bow * 9.0 + s * 70.0, y * 1.1)) * 0.6 + vnoise(vec2(bow * 24.0 + s * 30.0, y * 2.4)) * 0.4;
    float a = step(0.4 + 0.3 * d * d + 0.16 * (1.0 - y) + t * 0.42, hair + 0.08) * vAlpha * smoothstep(0.0, 0.12, y) * (1.0 - t * t); if (a < 0.01) discard;
    lay(vHue, a, 0.0);
  } else if (k == ${S.BLOT}) {
    vec2 ink = inkBloom(q, seed, t); if (ink.x < 0.01) discard; lay(vHue * mix(1.1, 0.55, ink.y), ink.x * vAlpha, 0.0);
  } else if (k == ${S.PUFF}) {
    if (dot(q, q) > 1.0) discard;
    float n = vnoise(q * 2.3 + seed * 40.0), rough = (vnoise(q * 7.0 + seed * 13.0 + fr * 3.1) - 0.5) * 0.06;
    float d = cloud(q, seed, fr, vTurn) + rough; if (d > 0.0) discard;
    // Drawn like an animator would: a big billow, a smaller one rolling in front of it, each lit from above.
    float under = cloud(q + vec2(0.12, -0.3), seed + 0.13, fr, vTurn) + rough;
    vec2 qi = (q - vec2(0.1 - 0.3 * hash(vec2(seed, 3.0)), -0.2)) * 1.75; float roll = cloud(qi, seed + 0.31, fr, vTurn.yx) + rough;
    float shade = max(step(0.0, under) * step(0.0, roll), smoothstep(0.26, 0.2, roll) * step(0.0, roll) * step(qi.y, 0.25));
    shade = max(shade, step(roll, 0.0) * step(0.02, cloud(qi + vec2(0.1, -0.42), seed + 0.31, fr, vTurn.yx)));
    // Holes open and the edge stays: a wash drying out.
    float gone = smoothstep(-0.09, 0.09, n - (t * 1.75 - 0.72)), rim = smoothstep(-0.085, -0.015, d);
    vec3 c = mix(vLit, vShade, shade * 0.92);
    c = mix(c, vShade * vec3(0.8, 0.8, 0.95), rim * 0.7);
    float a = vAlpha * gone * mix(1.0, 0.36, smoothstep(0.08, 0.7, t));
    a = max(a, vAlpha * rim * 0.35 * (1.0 - t) * step(0.3, t));
    if (a < 0.01) discard;
    lay(c, a, smoothstep(0.35, 0.8, a));
  } else if (k == ${S.SPRAY}) {
    // Water beaten to mist: two pale washes one inside the other, bleeding at the edge.
    float n = vnoise(q * 1.5 + vec2(seed * 50.0, fr * 0.13)) * 0.65 + vnoise(q * 3.7 + vec2(seed * 20.0, -fr * 0.21)) * 0.35, r = length(q);
    float w = 1.0 - r + (n - 0.5) * 0.95 - t * 0.35, soft = 0.1 + 0.25 * t;
    float a = (0.42 * smoothstep(0.12, 0.12 + soft, w) + 0.36 * smoothstep(0.5, 0.5 + soft, w)) * smoothstep(1.0, 0.7, r);
    a = vAlpha * a * (1.0 - smoothstep(0.45, 1.0, t)); if (a < 0.01) discard;
    lay(mix(vShade, vLit, smoothstep(0.4, 0.6, n * 0.6 + q.y * 0.3 + 0.25) * 0.75), a, 0.0);
  } else if (k == ${S.ROOST}) {
    float y = q.y * 0.5 + 0.5, bend = q.x - (y - 1.0) * y * 0.8, w = 0.12 + 0.5 * y * (1.35 - y);
    float cut = vnoise(vec2(q.x * 7.0 + seed * 30.0, y * 3.2 - fr * 1.4)), d = abs(bend) / w;
    if (d > 1.0 + (cut - 0.5) * 0.5 || y > 0.72 + cut * 0.4) discard;
    float a = vAlpha * step(0.34 + y * 0.18, cut + 0.24 * (1.0 - y)) * smoothstep(0.0, 0.06, y);
    if (a < 0.01) discard;
    lay(mix(vShade, vLit, step(0.45, cut)), a, 0.0);
  } else if (k == ${S.DROP}) {
    // A bead of water: dark rim, one light.
    float r = length(q); if (r > 0.95) discard;
    lay(r > 0.62 ? vShade : vLit * 1.5, vAlpha * (r > 0.62 ? 0.75 : 0.9) * (1.0 - smoothstep(0.7, 1.0, t)), 0.0);
  } else if (k == ${S.DRIP}) {
    // Water strung off an edge: it hangs, stretches, breaks into beads.
    float y = q.y * 0.5 + 0.5, run = y * 2.4 - fr * 0.42 + seed * 17.0, bead = fract(run), id = floor(run), long_ = 0.35 + 0.55 * hash(vec2(id, seed * 31.0));
    float w = 0.85 * smoothstep(0.0, 0.3, bead) * smoothstep(long_, long_ - 0.16, bead); if (abs(q.x) > w) discard;
    lay(mix(vShade, vLit * 1.25, step(q.x, 0.25)), vAlpha * (1.0 - y * 0.45), 0.0);
  } else if (k == ${S.PETAL}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float flip = 0.3 + 0.7 * abs(sin(fr * 0.5 + seed * 20.0)); p.x /= flip;
    float edge = abs(p.x) - 0.62 * sqrt(max(0.0, 1.0 - p.y * p.y)) * (0.75 + 0.35 * p.y) + 0.5 * max(0.0, p.y - 0.72) * smoothstep(0.22, 0.0, abs(p.x)); if (edge > 0.0) discard;
    lay(mix(vShade, vLit, step(p.x * 0.4 - 0.1, p.y * 0.3 + 0.1)), vAlpha * (1.0 - smoothstep(0.7, 1.0, t)), 0.0);
  } else if (k == ${S.CHIP}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float flip = 0.25 + 0.75 * abs(sin(fr * 1.7 + seed * 20.0));
    if (abs(p.x) + abs(p.y) / flip * 0.7 > 0.8 + 0.2 * p.x) discard;
    lay(mix(vShade, vLit, step(0.5, flip)), vAlpha * (1.0 - smoothstep(0.8, 1.0, t)), 0.0);
  } else if (k == ${S.RING}) {
    float r = length(q), e = mix(0.35, 0.95, sqrt(floor(t * 4.0) / 4.0 + 0.1)), w = mix(0.2, 0.07, t);
    float a = smoothstep(w, w * 0.45, abs(r - e)) * step(0.22, vnoise(vec2(atan(q.y, q.x) * 2.0 + 7.0, seed * 40.0 + fr))) + step(r, 0.16) * step(t, 0.25);
    if (a < 0.05) discard; lay(vLit * 1.3, a * vAlpha * (1.0 - t * 0.6), 0.0);
  } else {
    // SHEET: ink opening on the wet road.
    vec2 ink = inkBloom(q, seed, t); if (ink.x < 0.01) discard; lay(vHue * mix(1.0, 0.6, ink.y), ink.x * vAlpha, 0.0);
  }
}`;

export const LIGHT_FRAG = /* glsl */ `
precision highp float;
in vec2 vQ; in vec3 vLit, vShade, vHue; flat in vec4 vInfo; flat in vec2 vTurn; flat in float vKind; in float vAlpha;
${NOISE}${PAINT_OUT}
void main() {
  vec2 q = vQ; float t = vInfo.x, seed = vInfo.y, fr = vInfo.z, y = q.y * 0.5 + 0.5; int k = int(vKind + 0.5);
  if (k == ${S.SPARK}) {
    // One hot stroke: pressed at the head, lifted at the tail.
    float w = pow(y, 0.7) * (1.0 - smoothstep(0.9, 1.0, y)) * (0.8 + 0.3 * vnoise(vec2(y * 6.0, seed * 50.0 + fr))), d = abs(q.x) / max(w, 0.01);
    if (d > 1.0) discard;
    vec3 c = mix(vHue, vHue.b > vHue.r ? vec3(0.95, 1.05, 1.2) : vec3(1.0, 0.9, 0.62) * 2.3, step(d, 0.55) * step(t, 0.72));
    shine(c, vAlpha);
  } else if (k == ${S.FLAME}) {
    // Cel flame: three flat tones inside one another, tongues redrawn on twos.
    float lick = (vnoise(vec2(y * 3.4 - fr * 1.9, seed * 20.0)) - 0.5) * y * 0.9, tear = vnoise(vec2(q.x * 4.0 + fr * 3.0, y * 2.0 - fr * 2.7)) * 0.42;
    float body = pow(sin(3.1416 * pow(clamp(y * 0.94 + 0.05, 0.0, 1.0), 0.55)), 0.75), d = abs(q.x + lick) / max(body, 0.02) + tear * y;
    if (d > 1.0) discard;
    vec3 c = d < 0.34 - y * 0.12 ? vec3(1.0, 0.95, 0.8) * 2.6 : d < 0.68 - y * 0.2 ? vec3(1.0, 0.62, 0.16) * 1.9 : vHue;
    shine(c, vAlpha);
  } else if (k == ${S.STAR}) {
    vec2 p = mat2(vTurn.x, vTurn.y, -vTurn.y, vTurn.x) * q; float a = atan(p.y, p.x), r = length(p), n = 9.0, id = floor((a + 3.1416) / 6.2832 * n), f = abs(fract((a + 3.1416) / 6.2832 * n) - 0.5) * 2.0;
    float len = 0.38 + 0.62 * hash(vec2(id, floor(seed * 90.0) + fr)), e = mix(len, 0.24, pow(f, 0.55)); if (r > e) discard;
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
    float u = (q.x + q.y * 0.3) * 24.0, id = floor(u), h = hash(vec2(id, seed * 90.0)), ph = fract(q.y * (1.5 + h) + fr * 0.31 + h * 9.0);
    float drop = step(0.3, h) * smoothstep(0.3, 0.05, abs(fract(u) - 0.5)) * smoothstep(0.0, 0.1, ph) * smoothstep(0.4, 0.16, ph) * exp(-5.0 * d2) * rest * (0.3 + 0.7 * low) * 0.7 * t;
    float g = (glow + drop) * vAlpha; if (g < 0.002) discard; oColor = vec4(vHue * g, g * 0.2); oGuide = vec4(0.0);
  } else if (k == ${S.AIR}) {
    // Air as a line: it runs straight, then curls over at the end.
    float c = sin(y * (5.0 + seed * 3.0) + fr * 0.55 + seed * 40.0) * 0.55 * y * y + (vnoise(vec2(y * 3.0, seed * 60.0 + fr * 0.4)) - 0.5) * 0.3 * y;
    float w = 0.115 * sin(3.1416 * pow(y, 0.8)) + 0.012, d = abs(q.x - c); if (d > w) discard;
    float dry = step(0.28 + 0.3 * y, vnoise(vec2(y * 16.0 + seed * 9.0, q.x * 14.0 + fr)) + 0.25);
    oColor = vec4(vHue * vAlpha * dry, vAlpha * dry * 0.5); oGuide = vec4(0.0);
  } else if (k == ${S.CONE}) {
    // A headlight seen in wet air: a pale wash with no edge.
    float w = 0.1 + 0.9 * y, d = abs(q.x) / w; if (d > 1.0) discard;
    float n = vnoise(vec2(q.x * 2.0 + seed * 30.0, y * 5.0 - fr * 0.25)), a = (1.0 - y) * (1.0 - y) * (0.7 + n * 0.7) * pow(smoothstep(1.0, 0.0, d), 1.4) * smoothstep(0.0, 0.06, y) * vAlpha;
    oColor = vec4(vHue * a, a * 0.35); oGuide = vec4(0.0);
  } else if (k == ${S.SWISH}) {
    // Dry brush pulled hard: bristles part towards the tail.
    float bow = q.x - (y * y - y) * 1.4 * (seed > 0.5 ? 1.0 : -1.0), w = 0.5 * pow(sin(3.1416 * pow(y, 0.65)), 0.7), d = abs(bow) / max(w, 0.01); if (d > 1.0) discard;
    float bristle = vnoise(vec2(bow * 15.0 + seed * 70.0, y * 2.2)), dry = step(0.2 + 0.55 * abs(y - 0.35) + t * 0.6, bristle + 0.22);
    if (dry < 0.5) discard; shine(vHue, vAlpha);
  } else {
    // MOTH: two wings, up or down.
    float up = mod(fr, 2.0) < 0.5 ? 0.9 : 0.25; vec2 p = vec2(abs(q.x), q.y - abs(q.x) * up);
    if (length(p * vec2(1.0, 1.9) - vec2(0.42, 0.0)) > 0.46) discard; shine(vHue, vAlpha);
  }
}`;
