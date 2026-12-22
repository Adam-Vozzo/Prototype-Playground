/** GLSL for the sprite-stack renderer. See diorama.ts for the pass order. */

const common = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
`;

/** Shared by voxel parts in the colour pass and the shadow pass. */
export const voxVert = /* glsl */ `
${common}
in vec2 corner;
in vec4 aPos;   // xyz cell, w face 0–5
in vec4 aSize;  // w, h, ao, flags
in vec4 aColor;
in vec4 aNormal;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec3 uWFrom, uWAlong, uWAmp;
uniform vec4 uWave; // cycles, waves, phase, on
uniform float uT;
out vec3 vLocal;
out vec3 vWorld;
out float vDepth;
flat out vec3 vFace;
flat out vec3 vSoft;
flat out vec3 vColor;
flat out vec2 vInfo; // ao, flags
void main() {
  int f = int(aPos.w + 0.5), axis = f / 2, s = f - axis * 2;
  vec2 c = s == 1 ? corner : corner.yx;
  vec3 A = vec3(axis == 0, axis == 1, axis == 2), U = A.zxy, V = A.yzx;
  // Grown by a hair so neighbouring faces of different sizes never leave cracks.
  vec3 p = aPos.xyz + A * float(s) + U * (c.x * (aSize.x + 0.06) - 0.03) + V * (c.y * (aSize.y + 0.06) - 0.03);
  vLocal = p;
  vFace = A * (float(s) * 2.0 - 1.0);
  vSoft = aNormal.xyz;
  vColor = aColor.rgb;
  vInfo = aSize.zw;
  if (uWave.w > 0.5) {
    float w = clamp(dot(p - uWFrom, uWAlong) / dot(uWAlong, uWAlong), 0.0, 1.0);
    float k = 6.2831853 * (uWave.x * uT - uWave.y * w + uWave.z);
    p += uWAmp * w * (0.35 + 0.65 * w) * (sin(k) * 0.8 + sin(k * 2.0 + 1.7) * 0.2);
  }
  vec4 W = modelMatrix * vec4(p, 1.0);
  vWorld = W.xyz;
  vec4 E = viewMatrix * W;
  vDepth = -E.z;
  gl_Position = projectionMatrix * E;
}`;

export const depthFrag = /* glsl */ `
${common}
out vec4 o;
void main() { o = vec4(1.0); }`;

const lighting = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uTone[6];
uniform vec3 uSunC, uRim, uRimDir, uGround;
uniform mat4 uShadowM;
uniform highp sampler2D uShadow;
uniform float uShadowOn;
uniform vec4 uFog;   // near, far, max, on
uniform vec3 uFogC;
uniform vec4 uMist;  // bottom, top, amount, on
uniform vec4 uLampP[6]; // xyz, radius
uniform vec4 uLampC[6]; // rgb, power
uniform int uLamps;
uniform vec3 uStop[6];
uniform float uAt[6];
uniform int uStops;
uniform vec4 uWin;   // clip rect in fragment coords
uniform float uPortal;
/** Sky colour by elevation, smooth between stops. */
vec3 skyAt(float e) {
  vec3 c = uStop[0];
  for (int i = 1; i < uStops; i++) c = mix(c, uStop[i], smoothstep(uAt[i - 1], uAt[i], e));
  return c;
}
/** Highlights roll off instead of clipping. */
vec3 shoulder(vec3 c) { vec3 h = max(c - 0.78, 0.0); return min(c, 0.78) + 0.22 * (1.0 - exp(-h / 0.22)); }
/** 0 in shadow … 1 lit, soft edged. */
float sunlit(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec4 q = uShadowM * vec4(w + n * 1.4, 1.0);
  vec3 s = q.xyz * 0.5 + 0.5;
  if (any(lessThan(s.xy, vec2(0.004))) || any(greaterThan(s.xy, vec2(0.996))) || s.z > 1.0) return 1.0;
  float sz = float(textureSize(uShadow, 0).x), a = 0.0;
  vec2 uv = s.xy * sz - 0.5, f = fract(uv), b = floor(uv);
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    float wx = x == -1 ? 1.0 - f.x : x == 2 ? f.x : 1.0, wy = y == -1 ? 1.0 - f.y : y == 2 ? f.y : 1.0;
    a += wx * wy * step(s.z, texelFetch(uShadow, ivec2(b) + ivec2(x, y), 0).r + 0.0010);
  }
  return a / 9.0;
}
/** Tone ramp: 0 deep shadow … 1 full light. Shadows lean cool, light leans warm. */
vec3 ramp(float v) {
  float x = clamp(v, 0.0, 1.0) * 5.0;
  int i = int(min(floor(x), 4.0));
  return mix(uTone[i], uTone[i + 1], x - float(i));
}
/** What polished metal mirrors: this world's own sky, its ground, and the sun. */
vec3 mirror(vec3 r, float warm) {
  float e = r.y;
  vec3 up = skyAt(max(e, 0.02)) * (1.0 + 0.55 * exp(-abs(e - 0.12) * 7.0)), down = uGround * (0.42 + 0.5 * smoothstep(-0.9, -0.1, e));
  vec3 c = mix(down, up, smoothstep(-0.07, 0.05, e));
  c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))), 0.35 + 0.5 * warm) * 1.18;
  float s = max(dot(r, uSun), 0.0);
  return c + uSunC * (pow(s, 90.0) * 2.4 + pow(s, 9.0) * 0.42);
}
/** face: the voxel side; soft: the sculpted surface. crisp = how much of the voxel facet shows. */
vec3 shade(vec3 base, vec3 w, vec3 face, vec3 soft, float ao, int flags, float crisp) {
  vec3 n = normalize(mix(soft, face, crisp)), v = normalize(cameraPosition - w);
  float lit = sunlit(w, soft * 1.2), open = 1.0 - ao, nl = dot(n, uSun);
  float key = smoothstep(-0.34, 0.95, nl) * mix(0.14, 1.0, lit);
  float amt = (key * 0.74 + (0.5 + 0.5 * n.y) * 0.30) * (0.36 + 0.64 * open);
  vec3 c = base * ramp(amt);
  float edge = 1.0 - max(dot(n, v), 0.0);
  if ((flags & 8) != 0) {
    vec3 m = mirror(reflect(-v, n), clamp((base.r - base.b) * 2.2, 0.0, 1.0)) * mix(0.55, 1.0, lit) * (0.35 + 0.65 * open);
    c = base * m * mix(1.0, 1.35, edge * edge) + max(m - 1.0, 0.0) * 0.5;
  } else {
    // A little sheen, so cloth and skin feel like something.
    vec3 h = normalize(uSun + v);
    float sp = (flags & 16) != 0 ? pow(max(dot(n, h), 0.0), 60.0) * 0.9 : pow(max(dot(n, h), 0.0), 14.0) * 0.10;
    c += uSunC * sp * lit * open;
    // Bounce from the ground on undersides.
    c += base * uGround * max(-n.y, 0.0) * 0.22 * open;
  }
  float rim = smoothstep(0.30, 0.95, edge) * clamp(dot(n, uRimDir) * 1.3 + 0.25, 0.0, 1.0) * open;
  c += uRim * (base * 0.75 + 0.25) * rim;
  for (int i = 0; i < uLamps; i++) {
    vec3 t = uLampP[i].xyz - w;
    float r = length(t), a = clamp(1.0 - r / uLampP[i].w, 0.0, 1.0);
    a *= a * (0.25 + 0.75 * clamp(dot(n, t / max(r, 0.01)) + 0.2, 0.0, 1.0)) * (0.35 + 0.65 * open) * uLampC[i].w;
    c += (base * 0.95 + 0.04) * uLampC[i].rgb * a * 1.8;
  }
  return c;
}
vec3 fog(vec3 c, float depth, float y) {
  float f = uFog.w < 0.5 ? 0.0 : smoothstep(0.0, 1.0, (depth - uFog.x) / (uFog.y - uFog.x)) * uFog.z;
  if (uMist.w > 0.5) f = max(f, (1.0 - smoothstep(uMist.x, uMist.y, y)) * uMist.z * smoothstep(uFog.x * 0.8, uFog.y * 0.8, depth));
  return mix(c, uFogC, f);
}
void clipWindow(float pop, float z) {
  if (uPortal < 0.5) return;
  bool inside = all(greaterThanEqual(gl_FragCoord.xy, uWin.xy)) && all(lessThan(gl_FragCoord.xy, uWin.zw));
  if (!inside && (pop < 0.5 || z < 0.0)) discard;
}
`;

export const voxFrag = /* glsl */ `
${common}
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform float uId, uPop, uSnap, uCrisp, uStep;
${lighting}
in vec3 vLocal;
in vec3 vWorld;
in float vDepth;
flat in vec3 vFace;
flat in vec3 vSoft;
flat in vec3 vColor;
flat in vec2 vInfo;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
  clipWindow(uPop, vWorld.z);
  mat3 M = mat3(modelMatrix);
  // Light each voxel as one piece, so it reads as a tiny solid block.
  vec3 cell = floor(vLocal - vFace * 0.5) + 0.5 + vFace * 0.5;
  vec3 w = uSnap > 0.5 ? (modelMatrix * vec4(cell, 1.0)).xyz : vWorld;
  int flags = int(vInfo.y + 0.5), g = flags & 7;
  vec3 c = g > 0 ? vColor * (0.85 + 0.35 * float(g) / 7.0) : shade(vColor, w, normalize(M * vFace), normalize(M * vSoft), vInfo.x / 15.0, flags, uCrisp);
  float hot = clamp(dot(c, vec3(0.3, 0.5, 0.2)) - 1.05, 0.0, 1.0);
  oColor = vec4(shoulder(fog(c, vDepth * (g > 0 ? 0.8 : 1.0), vWorld.y)), 1.0);
  oInfo = vec4(max(float(g) / 7.0, hot), uId, uStep, 1.0);
}`;

export const landVert = /* glsl */ `
${common}
in vec3 position;
in vec3 normal;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec2 uScroll; // period, laps
uniform float uT;
out vec3 vWorld;
out vec3 vAt;
out vec3 vN;
out float vDepth;
void main() {
  vAt = position; vN = normal;
  vWorld = position + vec3(uScroll.x * fract(uT * uScroll.y), 0.0, 0.0);
  vec4 E = viewMatrix * vec4(vWorld, 1.0);
  vDepth = -E.z;
  gl_Position = projectionMatrix * E;
}`;
export const landFrag = /* glsl */ `
${common}
uniform vec3 cameraPosition;
${lighting}
uniform sampler2D uSkin;
uniform vec4 uRect; // x0 z0 x1 z1
in vec3 vWorld;
in vec3 vAt;
in vec3 vN;
in float vDepth;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
  clipWindow(0.0, vWorld.z);
  vec2 uv = (vAt.xz - uRect.xy) / (uRect.zw - uRect.xy);
  vec4 t = texture(uSkin, uv);
  vec3 n = normalize(vN), c = shade(t.rgb, vWorld, n, n, 0.0, t.a < 0.75 ? 16 : 0, 0.0);
  oColor = vec4(shoulder(fog(c, vDepth, vWorld.y)), 1.0);
  oInfo = vec4(0.0, 0.0, 0.0, 1.0);
}`;

export const waterVert = /* glsl */ `
${common}
in vec2 corner;
uniform mat4 viewMatrix, projectionMatrix;
uniform vec4 uRect;
uniform float uY, uSwell, uT;
out vec3 vWorld;
out float vDepth;
void main() {
  vec3 p = vec3(mix(uRect.x, uRect.z, corner.x), uY, mix(uRect.y, uRect.w, corner.y));
  if (uSwell > 0.0) p.y += uSwell * (sin(p.x * 0.045 + 6.2831853 * uT) * 0.6 + sin(p.z * 0.06 - 6.2831853 * uT * 2.0) * 0.4);
  vWorld = p;
  vec4 E = viewMatrix * vec4(p, 1.0);
  vDepth = -E.z;
  gl_Position = projectionMatrix * E;
}`;
export const waterFrag = /* glsl */ `
${common}
uniform vec3 cameraPosition;
${lighting}
uniform vec3 uCol[3]; // deep, shallow, foam
uniform vec2 uFlow;
uniform float uScale, uT, uShine;
uniform vec2 uRip[4];
uniform int uRips;
in vec3 vWorld;
in float vDepth;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
/** Wavelet height; two copies half a loop apart are cross-faded so the flow never jumps. */
float waves(vec2 c) {
  float s = 0.0;
  for (int k = 0; k < 2; k++) {
    float p = fract(uT * 2.0 + float(k) * 0.5), w = 1.0 - abs(p * 2.0 - 1.0);
    vec2 q = c / vec2(uScale * 2.2, uScale) + uFlow * (p - 0.5) + float(k) * 17.3;
    s += w * (vn(q) * 0.62 + vn(q * 2.3 + 9.0 - uFlow.yx * (p - 0.5)) * 0.38);
  }
  for (int i = 0; i < uRips; i++) {
    float r = length((c - uRip[i]) * vec2(1.0, 1.3));
    s += 0.5 * sin(r * 0.5 - 6.2831853 * uT * 4.0) * exp(-r * 0.04);
  }
  return s;
}
void main() {
  clipWindow(0.0, vWorld.z);
  vec2 c = floor(vWorld.xz * 1.0) + 0.5;
  float e = 0.8, h = waves(c), hx = waves(c + vec2(e, 0.0)), hz = waves(c + vec2(0.0, e));
  vec3 n = normalize(vec3((h - hx) * 1.1, 1.0, (h - hz) * 1.1)), v = normalize(cameraPosition - vWorld);
  float fres = 0.10 + 0.90 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  float lit = sunlit(vec3(c.x, vWorld.y, c.y), vec3(0.0, 1.0, 0.0));
  vec3 body = mix(uCol[0], uCol[1], smoothstep(0.25, 0.85, h)) * mix(uTone[2], vec3(1.05), lit);
  float s = max(dot(r, uSun), 0.0);
  vec3 col = mix(body, skyAt(r.y) * 1.05, clamp(fres * uShine, 0.0, 0.92)) + uSunC * (pow(s, 160.0) * 1.6 + pow(s, 22.0) * 0.16) * lit;
  col = mix(col, uCol[2], smoothstep(0.80, 0.90, h) * 0.55);
  for (int i = 0; i < uLamps; i++) {
    vec3 t = uLampP[i].xyz - vWorld;
    float k = clamp(1.0 - length(t) / uLampP[i].w, 0.0, 1.0);
    col += uLampC[i].rgb * uLampC[i].w * (k * k * 0.35 + pow(max(dot(r, normalize(t)), 0.0), 24.0) * k * 1.4);
  }
  float hot = clamp(dot(col, vec3(0.3, 0.5, 0.2)) - 1.05, 0.0, 1.0);
  oColor = vec4(shoulder(fog(col, vDepth, vWorld.y)), 1.0);
  oInfo = vec4(hot, 0.0, 0.0, 1.0);
}`;

export const partVert = /* glsl */ `
${common}
in vec3 position;
in vec3 normal;
in vec4 aSeed;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec3 uCenter, uBox, uTrips; // whole box lengths travelled per loop
uniform vec3 uVel;
uniform vec3 uPal[5];
uniform int uPals;
uniform float uT, uSway, uSize, uStretch, uTwinkle, uPuff;
out vec4 vPuff; // across, up, density, seed
out vec3 vWorld;
out float vDepth;
flat out vec3 vColor;
flat out vec3 vN;
void main() {
  vec3 s = fract(aSeed.xyz + uTrips * uT);
  float tw = 6.2831853 * (uT * floor(1.0 + aSeed.w * 3.0) + aSeed.x * 7.0);
  float k = uSize * (0.65 + aSeed.w * 0.7);
  if (uTwinkle > 0.5) k *= max(0.0, sin(tw * 1.0) * 0.9 + 0.25);
  float life = uTrips.y != 0.0 ? s.y : uTrips.x != 0.0 ? s.x : s.z;
  if (uTrips.y < 0.0) life = 1.0 - life;
  vPuff = vec4(position.xy * 2.0, uPuff * sin(3.14159 * life) * (0.7 + 0.6 * aSeed.w), aSeed.x * 40.0);
  if (uPuff > 0.0) k *= 0.35 + 1.1 * life;
  else k *= smoothstep(0.0, 0.06, life) * smoothstep(1.0, 0.94, life);
  vec3 p = uCenter + (s - 0.5) * uBox;
  p.x += uSway * sin(tw + s.y * 9.0);
  p.z += uSway * 0.6 * cos(tw * 1.0 + s.y * 7.0);
  vec3 q = position * k;
  if (uStretch > 0.0) { vec3 d = normalize(uVel + 1e-5); q += d * dot(position, d) * k * uStretch; }
  vec4 W = modelMatrix * vec4(uPuff > 0.0 ? p : p + q, 1.0);
  if (uPuff > 0.0) W.xyz += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x * (1.0 + uStretch) + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * k;
  vWorld = W.xyz;
  vN = normal;
  vColor = uPal[int(floor(aSeed.w * 97.0)) % uPals];
  vec4 E = viewMatrix * W;
  vDepth = -E.z;
  gl_Position = projectionMatrix * E;
}`;
export const partFrag = /* glsl */ `
${common}
uniform vec3 cameraPosition;
uniform float uGlow, uPuff;
uniform mat4 viewMatrix;
${lighting}
in vec4 vPuff;
in vec3 vWorld;
in float vDepth;
flat in vec3 vColor;
flat in vec3 vN;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
  clipWindow(0.0, vWorld.z);
  vec3 n = vN;
  float rough = 0.0;
  if (uPuff > 0.0) {
    // A round billow: thin at the rim, broken up by noise, faded by dither so it layers without sorting.
    vec2 q = vPuff.xy, w = q * 2.1 + vPuff.w;
    float wisp = sin(w.x * 1.7 + sin(w.y * 2.3)) * 0.5 + sin(w.y * 1.9 + sin(w.x * 2.9 + 1.0)) * 0.5, r2 = dot(q, q) * (1.0 + 0.32 * wisp);
    float a = vPuff.z * smoothstep(1.0, 0.15, r2);
    if (a < fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(vPuff.w) * 61.0, vec2(0.06711056, 0.00583715))))) discard;
    n = normalize(transpose(mat3(viewMatrix)) * vec3(q * 0.9, sqrt(max(0.05, 1.0 - r2)) + 0.25 * wisp));
    rough = 1.0;
  }
  vec3 c = uGlow > 0.0 ? vColor : shade(vColor, vWorld, n, n, 0.0, 0, 0.0);
  oColor = vec4(shoulder(fog(c, vDepth, vWorld.y)), 1.0);
  oInfo = vec4(uGlow, 0.0, rough, 1.0);
}`;

export const fsVert = /* glsl */ `
${common}
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`;

export const skyFrag = /* glsl */ `
${common}
uniform vec3 cameraPosition;
${lighting}
uniform mat4 uInvPV;
uniform float uStars, uT;
uniform vec3 uStarC;
uniform vec2 uRes;
uniform vec4 uDisc;   // direction, angular radius (0 = none)
uniform vec3 uDiscC;
uniform vec4 uRays;   // count, strength, whole turns per loop, halo
uniform vec4 uCloud;  // cover, scale, drift, on
uniform vec3 uCloudL, uCloudD;
uniform vec2 uCloudY; // elevations the clouds live between
in vec2 vUv;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return vn(p) * 0.50 + vn(p * 2.03 + 7.0) * 0.27 + vn(p * 4.1 + 3.0) * 0.15 + vn(p * 8.3) * 0.08; }
void main() {
  clipWindow(0.0, -1.0);
  vec4 f = uInvPV * vec4(gl_FragCoord.xy / uRes * 2.0 - 1.0, 1.0, 1.0);
  vec3 d = normalize(f.xyz / f.w - cameraPosition);
  vec3 c = skyAt(d.y);
  float glow = 0.0;
  if (uStars > 0.0 && d.y > -0.1) {
    for (int k = 0; k < 2; k++) {
      float sc = k == 0 ? 70.0 : 150.0;
      vec3 q = d * sc, cell = floor(q);
      float r = h3(cell + float(k) * 31.0);
      if (r < uStars * (k == 0 ? 0.012 : 0.03)) {
        vec3 o = fract(q) - 0.5 - (vec3(h3(cell + 3.0), h3(cell + 5.0), h3(cell + 9.0)) - 0.5) * 0.5;
        float tw = 0.65 + 0.35 * sin(6.2831853 * (uT * floor(1.0 + h3(cell + 1.0) * 3.0) + h3(cell + 2.0)));
        float a = smoothstep(k == 0 ? 0.30 : 0.24, 0.0, length(o)) * tw;
        c += uStarC * a * (k == 0 ? 1.0 : 0.55); glow = max(glow, a * 0.5);
      }
    }
  }
  if (uDisc.w > 0.0) {
    float ca = dot(d, uDisc.xyz), an = acos(clamp(ca, -1.0, 1.0));
    c += uDiscC * uRays.w * (exp(-max(an - uDisc.w, 0.0) * 5.5) * 0.55 + exp(-max(an - uDisc.w, 0.0) * 22.0) * 0.5);
    if (uRays.x > 0.0) {
      vec3 X = normalize(cross(vec3(0.0, 1.0, 0.001), uDisc.xyz)), Y = cross(uDisc.xyz, X);
      float th = atan(dot(d, Y), dot(d, X)) / 6.2831853 + uRays.z * uT / uRays.x;
      float r = abs(fract(th * uRays.x) - 0.5) * 2.0, alt = mod(floor(th * uRays.x), 2.0);
      float line = smoothstep(0.62, 0.9, r) * mix(0.45, 1.0, alt) * smoothstep(uDisc.w * 1.12, uDisc.w * 1.5, an) * exp(-an * 1.3);
      c += uDiscC * line * uRays.y;
    }
    float disc = smoothstep(uDisc.w, uDisc.w * 0.965, an);
    c = mix(c, uDiscC * (0.93 + 0.07 * ca), disc); glow = max(glow, disc * 0.3);
  }
  if (uCloud.w > 0.5) {
    float band = smoothstep(uCloudY.x - 0.10, uCloudY.x + 0.10, d.y) * (1.0 - smoothstep(uCloudY.y - 0.15, uCloudY.y + 0.15, d.y));
    if (band > 0.0) {
      vec3 base = vec3(d.x, d.y * 2.1, d.z) * uCloud.y;
      float a = 0.0, b = 0.0;
      for (int k = 0; k < 2; k++) {
        float p = fract(uT + float(k) * 0.5), w = 1.0 - abs(p * 2.0 - 1.0);
        vec3 q = base + vec3((p - 0.5) * uCloud.z, 0.0, float(k) * 5.0);
        q += (vn(q * 1.3) - 0.5) * 0.7;
        a += w * fbm(q); b += w * fbm(q + vec3(uSun.x, uSun.y * 1.6, uSun.z) * 0.22);
      }
      float th = 1.0 - uCloud.x, m = smoothstep(th - 0.05, th + 0.07, a * band + (band - 1.0) * 0.2);
      float li = clamp(0.5 + (a - b) * 5.0, 0.0, 1.0), thick = smoothstep(th, th + 0.35, a);
      vec3 cc = mix(uCloudD, uCloudL, li * (1.0 - thick * 0.35));
      cc += uSunC * 0.25 * pow(max(dot(d, uSun), 0.0), 6.0) * (1.0 - thick);
      c = mix(c, cc, m); glow *= 1.0 - m;
    }
  }
  oColor = vec4(shoulder(mix(c, uFogC, (1.0 - smoothstep(-0.06, 0.13, d.y)) * uFog.z * uFog.w * 0.9)), 1.0);
  oInfo = vec4(glow, 0.0, 0.0, 1.0);
}`;

/**
 * Samples → art pixels: averages the S×S samples, draws a fine line of the object's own darker
 * colour where one thing passes in front of another, and stores how far out of focus the pixel is.
 */
export const resolveFrag = /* glsl */ `
${common}
uniform sampler2D uColor, uInfo, uDepth;
uniform int uSi;
uniform vec2 uNF; // near, far
uniform float uLine;
uniform vec4 uFocus; // distance, sharp range, blur range, strength
uniform vec2 uContact; // radius in art px, strength
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
float lin(float z) { float n = z * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - n * (uNF.y - uNF.x)); }
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * uSi, lim = textureSize(uColor, 0) - 1;
  vec4 c = vec4(0.0); float glow = 0.0, dep = 1e6, line = 0.0, rough = 0.0;
  int N = uSi * uSi;
  for (int i = 0; i < N; i++) {
    ivec2 q = b + ivec2(i % uSi, i / uSi);
    vec4 s = texelFetch(uColor, q, 0), f = texelFetch(uInfo, q, 0);
    float d = s.a < 0.5 ? 1e6 : lin(texelFetch(uDepth, q, 0).r), k = 0.0;
    if (f.g > 0.002) for (int j = 0; j < 2; j++) {
      ivec2 o = j == 0 ? ivec2(uSi, 0) : ivec2(0, uSi), A = clamp(q + o, ivec2(0), lim), B = clamp(q - o, ivec2(0), lim);
      float a = lin(texelFetch(uDepth, A, 0).r) - d, e = lin(texelFetch(uDepth, B, 0).r) - d;
      bool ia = abs(texelFetch(uInfo, A, 0).g - f.g) > 0.002, ie = abs(texelFetch(uInfo, B, 0).g - f.g) > 0.002;
      if ((ia && a > 2.0) || (ie && e > 2.0)) k = 1.0;
      // Same object: only a real fold counts, not a surface seen edge-on.
      else if (max(a, e) > 6.0 && a + e > 6.0) k = max(k, 0.6);
    }
    c += vec4(s.rgb * s.a, s.a); glow += f.r; line += k; rough = max(rough, f.b); dep = min(dep, d);
  }
  c.rgb /= max(c.a, 1e-4); c.a /= float(N); glow /= float(N); line = line / float(N) * uLine * (1.0 - min(glow * 3.0, 1.0));
  c.rgb = mix(c.rgb, c.rgb * c.rgb * vec3(0.42, 0.36, 0.48), line);
  // Contact shading: darker where a point sits deeper than the middle of its two opposite neighbours.
  if (dep < 1e5 && uContact.y > 0.0) {
    float oc = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.39996, r = uContact.x * (0.18 + 0.82 * (float(i) + 0.5) / 12.0);
      ivec2 o = ivec2(vec2(cos(a), sin(a)) * r * float(uSi)), q = b + uSi / 2;
      float d1 = dep - lin(texelFetch(uDepth, clamp(q + o, ivec2(0), lim), 0).r), d2 = dep - lin(texelFetch(uDepth, clamp(q - o, ivec2(0), lim), 0).r);
      float e1 = clamp(d1, -9.0, 9.0) * smoothstep(13.0, 4.0, d1), e2 = clamp(d2, -9.0, 9.0) * smoothstep(13.0, 4.0, d2);
      oc += clamp((e1 + e2) * 0.5 - 0.25 - rough * 8.0, 0.0, 4.0) / 4.0;
    }
    oc = min(oc / 12.0 * uContact.y, 0.75) * (1.0 - min(glow * 3.0, 1.0));
    c.rgb = mix(c.rgb, c.rgb * c.rgb * vec3(0.55, 0.45, 0.62), oc);
  }
  float away = dep - uFocus.x, coc = smoothstep(uFocus.y, uFocus.y + uFocus.z, abs(away)) * uFocus.w * (away > 0.0 ? 0.8 : 1.0);
  oColor = c;
  oInfo = vec4(glow, coc, 0.0, 1.0);
}`;

export const blurFrag = /* glsl */ `
${common}
uniform sampler2D uTex, uMask;
uniform vec2 uDir;
uniform float uFirst; // 1 keep only what glows, 2 keep only what is out of focus
in vec2 vUv;
out vec4 o;
void main() {
  vec4 s = vec4(0.0); float w = 0.0;
  for (int i = -6; i <= 6; i++) {
    float k = exp(-float(i * i) / 14.0);
    vec2 u = vUv + uDir * float(i);
    vec4 c = texture(uTex, u);
    if (uFirst > 1.5) k *= 0.04 + texture(uMask, u).g;
    else if (uFirst > 0.5) c.rgb *= texture(uMask, u).r;
    s += c * k; w += k;
  }
  o = s / w;
}`;

export const finalFrag = /* glsl */ `
${common}
uniform sampler2D uTex, uGlow, uMask, uSoftT;
uniform float uBloom, uVig, uFade, uT;
uniform vec2 uArt, uPx; // art size, screen px per art px
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  ivec2 p = clamp(ivec2(floor(gl_FragCoord.xy / uPx)), ivec2(0), ivec2(uArt) - 1);
  vec4 c = texelFetch(uTex, p, 0);
  vec2 uv = (vec2(p) + 0.5) / uArt;
  float coc = texelFetch(uMask, p, 0).g;
  if (coc > 0.003 && c.a > 0.99) c.rgb = mix(c.rgb, texture(uSoftT, uv).rgb, coc);
  vec3 g = texture(uGlow, uv).rgb * uBloom * 2.4;
  c.rgb += g * (1.0 - c.rgb * 0.7) * step(0.01, c.a);
  // Grade: a gentle curve, then a touch more colour.
  c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.12);
  float l = dot(c.rgb, vec3(0.3, 0.55, 0.15));
  c.rgb = max(mix(vec3(l), c.rgb, 1.0), 0.0);
  vec2 v = uv - 0.5;
  c.rgb *= 1.0 - uVig * smoothstep(0.30, 1.05, dot(v, v) * 2.0);
  c.rgb += (hash(vec2(p)) - 0.5) / 160.0;
  o = vec4(clamp(c.rgb, 0.0, 1.0) * uFade * c.a, c.a);
}`;
