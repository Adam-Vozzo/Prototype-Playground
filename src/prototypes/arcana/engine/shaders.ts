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
uniform vec3 uTone[4];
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
/** Ordered dither threshold for this pixel, 0–1. */
float bayer(vec2 f) {
  ivec2 p = ivec2(f) & 3;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[p.y * 4 + p.x]) + 0.5) / 16.0;
}
/** x: 1 lit, 0 in shadow. y: how far away the thing casting it is. */
vec2 sunlit(vec3 w, vec3 n) {
  if (uShadowOn < 0.5) return vec2(1.0, 0.0);
  vec3 s = (uShadowM * vec4(w + n * 1.6, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(s.xy, vec2(0.004))) || any(greaterThan(s.xy, vec2(0.996))) || s.z > 1.0) return vec2(1.0, 0.0);
  float d = texelFetch(uShadow, ivec2(s.xy * float(textureSize(uShadow, 0).x)), 0).r;
  return s.z > d + 0.0012 ? vec2(0.0, (s.z - d) * 1399.0) : vec2(1.0, 0.0);
}
/** One of four flat tones: 0 deep, 1 shade, 2 the colour itself, 3 lit. Shade leans cool, light leans warm. */
int band(float v) { return v > 0.56 ? 3 : v > 0.14 ? 2 : v > -0.36 ? 1 : 0; }
/** face: the pixel's own side; soft: the sculpted surface. crisp = how much of the stacked slices shows. */
vec3 shade(vec3 base, vec3 w, vec3 face, vec3 soft, float ao, int flags, float crisp) {
  // Polished metal reads as smooth sweeps, everything else shows its slices a little.
  vec3 n = normalize(mix(soft, face, (flags & 8) != 0 ? 0.0 : crisp)), v = normalize(cameraPosition - w), h = normalize(uSun + v);
  float lit = sunlit(w, soft).x, nl = dot(n, uSun) - ao * 0.75;
  int b = band(nl);
  if (lit < 0.5) b = max(min(b, 2) - 1, 0);
  vec3 c = base * uTone[b];
  if ((flags & 8) != 0) {
    // Metal the way it is drawn by hand: bright sky, a dark horizon line, then the ground.
    float e = reflect(-v, n).y;
    int m = e > 0.62 ? 2 : e > 0.08 ? 3 : e > -0.16 ? 0 : 1;
    if (lit < 0.5 || ao > 0.45) m = max(m - 1, 0);
    c = base * (m == 3 ? vec3(1.10, 1.09, 1.05) : m == 2 ? vec3(0.84, 0.88, 0.94) : m == 1 ? vec3(0.62, 0.62, 0.70) : vec3(0.36, 0.36, 0.48));
    if (lit > 0.5 && dot(n, h) > 0.955) c = min(base * 1.25 + 0.30, 1.0);
  } else if ((flags & 16) != 0 && lit > 0.5 && dot(n, h) > 0.95) c = min(c + 0.38, 1.0);
  for (int i = 0; i < uLamps; i++) {
    vec3 t = uLampP[i].xyz - w;
    float r = length(t), a = clamp(1.0 - r / uLampP[i].w, 0.0, 1.0) * clamp(dot(n, t / max(r, 0.01)) + 0.35, 0.0, 1.0) * uLampC[i].w;
    c += (base + 0.05) * uLampC[i].rgb * floor(a * 4.0 + 0.5) / 4.0;
  }
  return c;
}
vec3 fog(vec3 c, float depth, float y) {
  float f = uFog.w < 0.5 ? 0.0 : smoothstep(0.0, 1.0, (depth - uFog.x) / (uFog.y - uFog.x)) * uFog.z;
  if (uMist.w > 0.5) f = max(f, (1.0 - smoothstep(uMist.x, uMist.y, y)) * uMist.z * smoothstep(uFog.x * 0.8, uFog.y * 0.8, depth));
  return mix(c, uFogC, floor(f * 6.0 + 0.5) / 6.0);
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
uniform float uId, uPart, uPop, uSnap, uCrisp, uInk;
uniform vec4 uFront; // the card's own plane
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
  clipWindow(uPop, dot(vWorld, uFront.xyz) - uFront.w);
  mat3 M = mat3(modelMatrix);
  // Light each voxel as one piece, so it reads as a tiny solid block.
  vec3 cell = floor(vLocal - vFace * 0.5) + 0.5 + vFace * 0.5;
  vec3 w = uSnap > 0.5 ? (modelMatrix * vec4(cell, 1.0)).xyz : vWorld;
  int flags = int(vInfo.y + 0.5), g = flags & 7;
  vec3 c = g > 0 ? vColor : shade(vColor, w, normalize(M * vFace), normalize(M * vSoft), vInfo.x / 15.0, flags, uCrisp);
  oColor = vec4(min(fog(c, vDepth * (g > 0 ? 0.8 : 1.0), vWorld.y), 1.0), 1.0);
  oInfo = vec4(float(g) / 7.0, uId, uPart, uPop > 0.5 ? 0.5 : uInk);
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
  vec3 n = normalize(vN), c = t.rgb * (dot(n, uSun) < uSun.y - 0.13 ? mix(uTone[1], vec3(1.0), 0.72) : dot(n, uSun) > uSun.y + 0.10 ? vec3(1.04, 1.03, 1.0) : vec3(1.0));
  // Shadows on the ground: solid close to what casts them, dotted further off.
  vec2 lit = sunlit(vWorld, n);
  ivec2 q = ivec2(gl_FragCoord.xy) & 1;
  if (lit.x < 0.5 && !(lit.y > 62.0 && q.x == 0 && q.y == 0)) c = t.rgb * mix(uTone[1], uTone[0], 0.35);
  for (int i = 0; i < uLamps; i++) {
    float a = clamp(1.0 - length(uLampP[i].xyz - vWorld) / uLampP[i].w, 0.0, 1.0) * uLampC[i].w;
    c += (t.rgb + 0.05) * uLampC[i].rgb * floor(a * 4.0 + bayer(gl_FragCoord.xy)) / 4.0;
  }
  oColor = vec4(min(fog(c, vDepth, vWorld.y), 1.0), 1.0);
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
  float lit = sunlit(vec3(c.x, vWorld.y, c.y), vec3(0.0, 1.0, 0.0)).x;
  vec3 body = mix(uCol[0], uCol[1], smoothstep(0.25, 0.85, h)) * mix(uTone[1], vec3(1.0), lit);
  float s = max(dot(r, uSun), 0.0);
  vec3 col = mix(body, skyAt(r.y) * 1.05, clamp(fres * uShine, 0.0, 0.92)) + uSunC * (pow(s, 160.0) * 1.6 + pow(s, 22.0) * 0.16) * lit;
  col = mix(col, uCol[2], smoothstep(0.80, 0.90, h) * 0.55);
  for (int i = 0; i < uLamps; i++) {
    vec3 t = uLampP[i].xyz - vWorld;
    float k = clamp(1.0 - length(t) / uLampP[i].w, 0.0, 1.0);
    col += uLampC[i].rgb * uLampC[i].w * (k * k * 0.35 + pow(max(dot(r, normalize(t)), 0.0), 24.0) * k * 1.4);
  }
  float hot = clamp(dot(col, vec3(0.3, 0.5, 0.2)) - 1.05, 0.0, 1.0);
  oColor = vec4(min(floor(fog(col, vDepth, vWorld.y) * 9.0 + bayer(gl_FragCoord.xy)) / 9.0, 1.0), 1.0);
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
out vec2 vPuff; // across, up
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
  vPuff = position.xy * 2.0;
  if (uPuff > 0.0) k *= sin(3.14159 * sqrt(life)) * (0.5 + 0.9 * uPuff) * (uTrips.x == 0.0 ? 1.0 : smoothstep(0.0, 0.1, s.x) * smoothstep(1.0, 0.8, s.x));
  else k *= smoothstep(0.0, 0.06, life) * smoothstep(1.0, 0.94, life);
  vec3 p = uCenter + (s - 0.5) * uBox;
  p.x += uSway * sin(tw + s.y * 9.0);
  p.z += uSway * 0.6 * cos(tw * 1.0 + s.y * 7.0);
  vec3 q = position * k;
  if (uStretch > 0.0) { vec3 d = normalize(uVel + 1e-5); q += d * dot(position, d) * k * uStretch; }
  vec4 W = modelMatrix * vec4(uPuff > 0.0 ? p : p + q, 1.0);
  if (uPuff > 0.0) W.xyz += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * position.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y) * k;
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
${lighting}
in vec2 vPuff;
in vec3 vWorld;
in float vDepth;
flat in vec3 vColor;
flat in vec3 vN;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
  clipWindow(0.0, vWorld.z);
  vec3 c = vColor;
  if (uPuff > 0.0) {
    // A drawn puff: body, a lighter side where the light falls, a crescent of shade. Neighbours melt into
    // one cloud with a single outline. It shrinks away, never fades.
    vec2 q = vPuff;
    float l = length(q - vec2(uSun.x, uSun.y) * 0.5);
    if (length(q) > 1.0) discard;
    c *= l > 1.12 ? mix(uTone[1], vec3(1.0), 0.45) : l < 0.62 ? vec3(1.06) : vec3(0.97, 0.96, 0.95);
  }
  oColor = vec4(min(fog(c, vDepth, vWorld.y), 1.0), 1.0);
  oInfo = vec4(uGlow, uPuff > 0.0 ? 0.998 : 0.0, 0.0, uPuff > 0.0 ? 0.8 : 1.0);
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
  // Flat bands of colour with a dotted seam between them.
  vec3 c = uStop[0];
  float glow = 0.0, dots = bayer(gl_FragCoord.xy);
  for (int i = 1; i < uStops; i++) c = mix(c, uStop[i], floor(clamp((d.y - uAt[i - 1]) / (uAt[i] - uAt[i - 1]), 0.0, 1.0) * 3.0 + 0.5 + (dots - 0.5) * 0.55) / 3.0);
  if (uStars > 0.0 && d.y > -0.1) {
    for (int k = 0; k < 2; k++) {
      float sc = k == 0 ? 70.0 : 150.0;
      vec3 q = d * sc, cell = floor(q);
      float r = h3(cell + float(k) * 31.0);
      if (r < uStars * (k == 0 ? 0.012 : 0.03)) {
        vec3 o = fract(q) - 0.5 - (vec3(h3(cell + 3.0), h3(cell + 5.0), h3(cell + 9.0)) - 0.5) * 0.5;
        float tw = 0.65 + 0.35 * sin(6.2831853 * (uT * floor(1.0 + h3(cell + 1.0) * 3.0) + h3(cell + 2.0)));
        float a = step(length(o), k == 0 ? 0.20 : 0.16) * step(0.5, tw);
        c += uStarC * a * (k == 0 ? 1.0 : 0.55); glow = max(glow, a * 0.5);
      }
    }
  }
  if (uDisc.w > 0.0) {
    float ca = dot(d, uDisc.xyz), an = acos(clamp(ca, -1.0, 1.0));
    c += uDiscC * uRays.w * floor((exp(-max(an - uDisc.w, 0.0) * 5.5) * 0.55 + exp(-max(an - uDisc.w, 0.0) * 22.0) * 0.5) * 6.0 + dots) / 6.0;
    if (uRays.x > 0.0) {
      vec3 X = normalize(cross(vec3(0.0, 1.0, 0.001), uDisc.xyz)), Y = cross(uDisc.xyz, X);
      float th = atan(dot(d, Y), dot(d, X)) / 6.2831853 + uRays.z * uT / uRays.x;
      float r = abs(fract(th * uRays.x) - 0.5) * 2.0, alt = mod(floor(th * uRays.x), 2.0);
      float line = smoothstep(0.62, 0.9, r) * mix(0.45, 1.0, alt) * smoothstep(uDisc.w * 1.12, uDisc.w * 1.5, an) * exp(-an * 1.3);
      c += uDiscC * line * uRays.y;
    }
    float disc = step(an, uDisc.w);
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
      float th = 1.0 - uCloud.x, m = step(th, a * band + (band - 1.0) * 0.2);
      float li = clamp(0.5 + (a - b) * 5.0, 0.0, 1.0), thick = smoothstep(th, th + 0.35, a);
      vec3 cc = mix(uCloudD, uCloudL, floor(li * (1.0 - thick * 0.35) * 2.0 + 0.5 + (dots - 0.5) * 0.3) / 2.0);
      c = mix(c, cc, m); glow *= 1.0 - m;
    }
  }
  oColor = vec4(min(c, 1.0), 1.0);
  oInfo = vec4(glow, 0.0, 0.0, 1.0);
}`;

/**
 * The ink. A one-pixel dark line hugs the outside of every figure, and a softer one marks where one of
 * its parts passes in front of another.
 */
export const inkFrag = /* glsl */ `
${common}
uniform sampler2D uColor, uInfo, uDepth;
uniform vec2 uNF, uPx; // near, far · output px per art px
uniform vec4 uWin;
uniform float uPortal, uLine, uFade;
uniform vec3 uInkC;
out vec4 o;
float lin(float z) { float n = z * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - n * (uNF.y - uNF.x)); }
void main() {
  ivec2 lim = textureSize(uColor, 0) - 1, p = clamp(ivec2(floor(gl_FragCoord.xy / uPx)), ivec2(0), lim);
  vec4 c = texelFetch(uColor, p, 0), f = texelFetch(uInfo, p, 0);
  float d = c.a < 0.5 ? 1e6 : lin(texelFetch(uDepth, p, 0).r), near = d, fold = 0.0;
  vec2 at = vec2(p) + 0.5;
  bool inside = uPortal < 0.5 || (all(greaterThanEqual(at, uWin.xy)) && all(lessThan(at, uWin.zw)));
  for (int i = 0; i < 4; i++) {
    ivec2 q = p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0);
    if (any(lessThan(q, ivec2(0))) || any(greaterThan(q, lim))) continue;
    vec4 g = texelFetch(uInfo, q, 0), k = texelFetch(uColor, q, 0);
    if (k.a < 0.5) continue;
    float e = lin(texelFetch(uDepth, q, 0).r);
    if (g.g > 0.002 && abs(g.g - f.g) > 0.002) {
      // Something else stands in front of this pixel: draw its line here.
      if (e < near - 1.5 && (inside || g.a < 0.6)) { near = e; c = vec4(g.a > 0.7 && g.a < 0.9 ? k.rgb * vec3(0.50, 0.48, 0.60) : mix(k.rgb * 0.4, uInkC, uLine), 1.0); }
    } else if (f.g > 0.002 && near == d && (i == 0 || i == 3) && e - d > (abs(g.b - f.b) > 0.002 ? 3.0 : 7.0)) fold = 1.0;
  }
  if (near == d && fold > 0.5) c.rgb *= f.a > 0.7 && f.a < 0.9 ? vec3(0.84, 0.83, 0.90) : vec3(0.42, 0.40, 0.50);
  o = vec4(c.rgb * uFade * c.a, c.a);
}`;
