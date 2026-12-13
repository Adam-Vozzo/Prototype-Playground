/**
 * Water: a cube of clear water held together like a blob.
 *
 * The body is opaque to the renderer but shades itself as deep, clear water: it refracts the
 * view ray through the cube and shades the (analytic) room behind it, absorbs red with depth,
 * reflects the room, and intersects the ray with a tapered whirlpool funnel whose mouth is a
 * real dimple in the view-facing surface (the vertex shader pulls the surface down around the vortex axis
 * and tilts it with the slosh). Hard hits throw a crown, a thin sheet that tears into drops,
 * and leave the wall wet: slightly darker and glossy, drying from the edge in.
 */
import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import { SURFACES } from './types';
import type { SkinDef } from './types';

const MAX_DROPS = 160;
const DROP_CAP = [48, 96, 160];
const ROOT_STEPS = [3, 4, 6]; // per half of the ray: 6 / 8 / 12 samples of the funnel
const BUBBLES = 6;
const MAX_DECALS = 48;
const CROWNS = 4;
const CROWN_SEG = 112;
const CROWN_ROWS = 24;
const GRAVITY = 7.5;

// A slow, rolling scalar field over the cube: the surface wobble and its ripple normals.
const waveGlsl = /* glsl */ `
float wave(vec3 p, float t) {
  float w = sin(p.x * 5.1 + t * 1.7 + sin(p.y * 3.3 - t * 1.1) * 1.2);
  w += sin(p.y * 4.3 - t * 1.3 + sin(p.z * 3.7 + t * 0.9) * 1.2);
  w += sin(p.z * 4.7 + t * 1.5 + sin(p.x * 2.9 - t * 1.2) * 1.2);
  return w / 3.0;
}
`;

// The whirlpool's free surface: how far the face that looks along the vortex axis is pushed
// along that axis (in half-cube units). A wide bowl, a steep throat, and the slosh tilt.
const surfGlsl = /* glsl */ `
uniform vec3 uAxis;
uniform vec3 uB1;
uniform vec3 uB2;
uniform float uPhase;
uniform vec3 uOff;
uniform vec3 uTilt;
uniform float uDip;
float surfH(vec3 x) {
  vec3 d = x - uOff;
  vec3 rv = d - uAxis * dot(d, uAxis);
  float r2 = dot(rv, rv);
  float bowl = 1.0 - smoothstep(0.0, 0.74, sqrt(r2));
  float dip = uDip * (0.45 * bowl * bowl + 0.55 * exp(-r2 / 0.04));
  // Spiral ridges bend both the reflected panel and the transmitted room.
  float r = sqrt(r2);
  float a = atan(dot(rv,uB2),dot(rv,uB1)+1e-6);
  float crest = 3.0*a - 7.0*log(r+.09) - uPhase;
  float ripple = sin(crest + .42*sin(2.*a+r*6.)) + .23*sin(2.*crest-a);
  float swell = smoothstep(.05,.28,r)*(1.-smoothstep(.55,1.,r));
  return .067*uDip*ripple*swell + dot(rv, uTilt) * (1.0 - smoothstep(0.7, 1.1, sqrt(r2))) - dip;
}
`;

const bodyVertex = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uCentre;
uniform vec3 uPenPos;
uniform vec3 uPenNeg;
uniform vec4 uSurge;
uniform float uSize;
uniform float uWaveT;
uniform float uSlosh;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vRest;
varying vec3 vNl;
${waveGlsl}
${surfGlsl}
void main() {
  vec3 p = position;
  float amp = uSize * (0.015 + 0.047 * uSlosh);
  p += normal * wave(position / uSize, uWaveT) * amp;
  // The vortex pulls the view-facing surface down into a dimple.
  float face = smoothstep(0.02, 0.50, dot(normal, uAxis));
  p += uAxis * surfH(position / (uSize * 0.5)) * uSize * 0.5 * face;
  vLocal = p;
  vRest = position;
  vNl = normal;
  vec4 w = modelMatrix * vec4(p, 1.0);

  // Pressed into a wall: the part near the wall spreads sideways, then everything is
  // clamped to the room so the body flattens against it.
  float fall = uSize * 0.7;
  vec3 dP = max(uHalf - w.xyz, 0.0);
  vec3 dN = max(w.xyz + uHalf, 0.0);
  vec3 b = uPenPos * exp(-dP / fall) + uPenNeg * exp(-dN / fall);
  vec3 rel = clamp((w.xyz - uCentre) / (uSize * 0.5), -1.0, 1.0);
  // It mushrooms on impact, but never further than a lip: no thin flap along the wall.
  float k = 1.25 + 2.5 * uSlosh;
  vec3 sp = min(b * k, vec3(uSize * 0.12));
  w.yz += rel.yz * sp.x;
  w.xz += rel.xz * sp.y;
  w.xy += rel.xy * sp.z;
  // Turn and flare the leading shoulder into the rolling sheet. Keep
  // the far side heavy so it looks like a wave running through the body.
  vec3 axis = uSurge.xyz;
  vec3 offset = w.xyz-uCentre;
  float nearWall = 1.-smoothstep(-.46,.33,dot(offset,axis));
  vec3 radial = offset-axis*dot(offset,axis);
  w.xyz += uSurge.w*nearWall*(.37*radial+.65*cross(axis,radial)-.08*axis);
  float gap = 0.004;
  w.xyz = clamp(w.xyz, -uHalf + gap, uHalf - gap);

  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const roomGlsl = /* glsl */ `
// The room, shaded the way room.ts does but with one light sample: good enough to be
// seen bent through water. o must be inside the room.
vec3 roomColor(vec3 o, vec3 d) {
  d += (1.0 - step(1e-5, abs(d))) * 1e-5;
  vec3 tt = (sign(d) * uHalf - o) / d;
  float t = min(tt.x, min(tt.y, tt.z));
  vec3 P = o + d * t;
  vec3 N;
  if (t == tt.x) N = vec3(-sign(d.x), 0.0, 0.0);
  else if (t == tt.y) N = vec3(0.0, -sign(d.y), 0.0);
  else N = vec3(0.0, 0.0, -sign(d.z));
  if (N.z < -0.5) return vec3(0.80, 0.79, 0.78) * (0.85 + 0.15 * d.y); // the open front
  vec3 dd = uHalf - abs(P);
  dd.z = P.z + uHalf.z;
  vec3 a = mix(1.0 - 0.3 * exp(-dd / 0.5), vec3(1.0), abs(N));
  float corner = a.x * a.y * a.z;
  vec3 L = vec3(0.0, uHalf.y, 0.0) - P;
  float d2 = dot(L, L);
  vec3 l = L * inversesqrt(d2 + 1e-5);
  float hh = 4.0 * uHalf.y * uHalf.y;
  float E = max(dot(N, l), 0.0) * max(l.y, 0.0) / (d2 + 0.3 * hh) * 1.3 * hh * 1.08;
  vec3 col = vec3(0.86, 0.845, 0.82) * (vec3(0.46, 0.474, 0.5) * corner + vec3(1.0, 0.965, 0.91) * E);
  // Seen through water the floor is a shade darker, with a dark band where it meets the
  // walls, so the bent horizon reads.
  float fy = P.y + uHalf.y;
  if (N.y > 0.5) col *= vec3(0.60, 0.66, 0.74);
  else col *= 1.0 - 0.38 * exp(-fy / 0.07);
  if (N.y < -0.5) {
    vec2 q = abs(P.xz) - uPanel;
    float sd = max(q.x, q.y);
    col = mix(col, vec3(3.2, 3.15, 3.0), 1.0 - smoothstep(-0.04, 0.04, sd));
  }
  return col;
}

`;

const bodyFragment = /* glsl */ `
uniform vec3 uHalf;
uniform vec2 uPanel;
uniform mat4 uInvModel;
uniform float uSize;
uniform float uWaveT;
uniform float uSlosh;

uniform float uSwirl;
uniform float uMouth;
uniform vec3 uCentre;
uniform vec4 uBub[BUBS];
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vRest;
varying vec3 vNl;
${waveGlsl}
${surfGlsl}

const vec3 ABSORB = vec3(1.35, 0.38, 0.12);

${roomGlsl}

float field(vec3 p) {
  return wave(p, uWaveT) + 0.22 * wave(p * 3.1 + 7.3, uWaveT * 1.6);
}

// Radius of the air core at height hg along the axis (half-cube units): a narrow throat
// that flares into the mouth at the surface and closes just above the bottom.
float coreR(float hg) {
  float up = clamp((hg + 0.8) / 1.8, 0.0, 1.0);
  return (0.08 + (uMouth - 0.08) * up * up * up) * smoothstep(-0.95, -0.7, hg);
}
float funnel(vec3 x) {
  float hg = dot(x, uAxis);
  return length(x - uAxis * hg) - coreR(hg);
}
// Three spiral foam arms, thick in places and thin in others.
float arms(float ang, float r, float hg) {
  // Radius grows with height on the funnel. Wind both terms the same way so
  // the foam wraps around the throat instead of running straight down it.
  float tw = 3.0 * ang - uPhase - 7.0 * log(r + 0.09) + .42*sin(2.*ang+r*6.) - 7.0 * (hg - 1.0);
  float c = 0.5 + 0.5 * cos(tw);
  float k = mix(2.0, 7.0, 0.5 + 0.5 * sin(ang - uPhase * 0.35 + 6.0 * r));
  return pow(max(c, 0.0), k) * (0.8 + 0.2 * sin(9.0 * ang + 14.0 * r + uPhase * 0.5));
}

void main() {
  vec3 V = normalize(vWorld - cameraPosition);
  mat3 inv3 = mat3(uInvModel);
  float h = uSize * 0.5;

  // ---- surface normal: the smooth cube, the vortex dimple and moving ripples ----
  vec3 nl = normalize(vNl);
  vec3 pw = vLocal / uSize;
  float e = 0.02;
  float f0 = field(pw);
  vec3 g = vec3(field(pw + vec3(e, 0.0, 0.0)), field(pw + vec3(0.0, e, 0.0)), field(pw + vec3(0.0, 0.0, e))) - f0;
  g /= e;
  g -= nl * dot(g, nl);
  vec3 xr = vRest / h;
  float face = smoothstep(0.02, 0.50, dot(nl, uAxis));
  float e2 = 0.03;
  float s0 = surfH(xr);
  vec3 gs = (vec3(surfH(xr + vec3(e2, 0.0, 0.0)), surfH(xr + vec3(0.0, e2, 0.0)), surfH(xr + vec3(0.0, 0.0, e2))) - s0) / e2;
  gs -= uAxis * dot(gs, uAxis);
  vec3 nlr = normalize(nl - g * (0.04 + 0.12 * uSlosh) - gs * face);
  vec3 N = normalize(nlr * inv3);
  if (dot(N, V) > -0.02) N = normalize(N - V * (dot(N, V) + 0.02));
  float NV = clamp(-dot(N, V), 0.0, 1.0);
  float om = 1.0 - NV;
  float om2 = om * om;
  float F = 0.03 + 0.62 * om2 * om2 * om;

  vec3 roomMax = uHalf * 0.998;
  vec3 po = clamp(vWorld, -roomMax, roomMax);

  // ---- reflection ----
  vec3 refl = roomColor(po, reflect(V, N)) * vec3(0.80, 0.90, 1.0);

  // ---- refraction through the body ----
  vec3 T = refract(V, N, 1.0 / 1.33);
  vec3 pl = clamp(vLocal, vec3(-h * 0.999), vec3(h * 0.999));
  vec3 dl = inv3 * T;
  dl += (1.0 - step(1e-5, abs(dl))) * 1e-5;
  vec3 tt = (sign(dl) * h - pl) / dl;
  float tExit = max(min(tt.x, min(tt.y, tt.z)), 0.02);
  // The far side is a smooth superellipsoid (no per-face normal flips) wobbling with the near one.
  vec3 ple = pl + dl * tExit;
  vec3 nle = normalize(sign(ple) * pow(abs(ple / h), vec3(5.0)) + dl * 1e-3 - g * 0.03);
  vec3 Ne = normalize(nle * inv3);
  vec3 T2 = refract(T, -Ne, 1.33);
  float tir = step(dot(T2, T2), 1e-6);
  T2 = mix(T2, T, tir);
  vec3 pe = clamp(vWorld + T * tExit, -roomMax, roomMax);
  vec3 behind = roomColor(pe, normalize(T2));
  // Looking out through the underside you mostly see the dark inside of the water again.
  float bottom = smoothstep(0.0, 1.0, -Ne.y);
  behind = mix(behind, vec3(0.02, 0.13, 0.30), bottom * 0.8);

  float thick = tExit / uSize;
  vec3 trans = exp(-ABSORB * thick);
  // Caustic shimmer on what is seen through it.
  float ca = 1.0 - abs(wave(ple / uSize * 2.6 + 3.1, uWaveT * 1.3));
  float ca2 = ca * ca;
  behind *= 1.0 + 0.12 * ca2 * ca2 * ca2;
  vec3 scatter = vec3(0.02, 0.22, 0.46) * (1.0 - exp(-thick * 1.3)) * 0.16;
  vec3 col = behind * trans + scatter;

  // ---- the whirlpool: the ray against a tapered funnel of air ----
  vec3 x0 = pl / h - uOff;
  vec3 dx = dl / h;
  float da = dot(dx, uAxis);
  vec3 xp = x0 - uAxis * dot(x0, uAxis);
  vec3 dp = dx - uAxis * da;
  float tc = clamp(-dot(xp, dp) / max(dot(dp, dp), 1e-5), 0.0, tExit); // nearest the axis
  // Walk to the point nearest the axis (so the thin throat is never stepped over), then on
  // to the far side, looking for the first crossing of the funnel wall; then close in on it.
  float ta = 0.0;
  float tb = 0.0;
  float fa = funnel(x0);
  float fb = fa;
  float found = 0.0;
  float tPrev = 0.0;
  float fPrev = fa;
  for (int i = 1; i <= STEPS; i++) {
    float t = tc * float(i) / float(STEPS);
    float f = funnel(x0 + dx * t);
    if (found < 0.5 && f * fPrev < 0.0) { ta = tPrev; tb = t; fa = fPrev; fb = f; found = 1.0; }
    tPrev = t;
    fPrev = f;
  }
  float fc = fPrev;
  for (int i = 1; i <= STEPS; i++) {
    float t = mix(tc, tExit, float(i) / float(STEPS));
    float f = funnel(x0 + dx * t);
    if (found < 0.5 && f * fPrev < 0.0) { ta = tPrev; tb = t; fa = fPrev; fb = f; found = 1.0; }
    tPrev = t;
    fPrev = f;
  }
  float tHit = tExit;
  if (found > 0.5) {
    for (int i = 0; i < 4; i++) {
      float tm = 0.5 * (ta + tb);
      float fm = funnel(x0 + dx * tm);
      if (fm * fa < 0.0) { tb = tm; fb = fm; } else { ta = tm; fa = fm; }
    }
    tHit = ta + (tb - ta) * fa / (fa - fb + sign(fa) * 1e-6);
    vec3 xh = x0 + dx * tHit;
    float hg = dot(xh, uAxis);
    vec3 rv = xh - uAxis * hg;
    float r = max(length(rv), 1e-4);
    float slope = (coreR(hg + 0.03) - coreR(hg - 0.03)) / 0.06;
    vec3 nf = normalize(rv / r - uAxis * slope);
    // Trace the room through the curved air interface. At grazing angles the
    // ray reflects back into the water. Tint both paths by the water traversed.
    vec3 nW = normalize(nf * inv3);
    bool inWater = funnel(x0) > 0.0;
    vec3 facing = faceforward(nW, T, nW);
    vec3 through = refract(T, facing, inWater ? 1.33 : 1.0 / 1.33);
    vec3 bounce = reflect(T, facing);
    float cosi = clamp(-dot(T, facing), 0.0, 1.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - cosi, 5.0);
    vec3 ray = dot(through, through) < 1e-5 ? bounce : through;
    vec3 origin = clamp(vWorld + T * tHit, -roomMax, roomMax);
    float airPath = min(tExit - tHit, 2.0 * r * h * cosi);
    vec3 att = exp(-ABSORB * max(0.0, tExit - airPath) / uSize);
    vec3 core = roomColor(origin, ray) * att + scatter;
    core = mix(core, refl * att, fresnel);
    // Foam only catches the light in narrow patches. Let the unbroken water
    // show through near the outline so a grazing ray does not produce a seam.
    float ang = atan(dot(rv, uB2), dot(rv, uB1));
    float arm = arms(ang, r, hg) * smoothstep(-0.8, -0.3, hg);
    core = mix(core, vec3(0.87, 0.97, 1.0), arm * 0.55);
    float coverage = smoothstep(0.0, 0.40, cosi) * smoothstep(0.0, 0.08, (tExit - tHit) / uSize);
    col = mix(col, core, 0.60 * coverage * clamp(uSwirl, 0.0, 1.0));
  }
  // A continuous shadow on either side of the interface.
  col *= 1.0 - 0.21 * exp(-abs(fc) * 7.0) * vec3(1.0, 0.75, 0.5);

  // A few fat bubbles caught in the swirl (placed on the CPU).
  float bub = 0.0;
  float dd2 = dot(dl, dl);
  for (int i = 0; i < BUBS; i++) {
    vec3 c = uBub[i].xyz;
    float rad = uBub[i].w;
    float tq = clamp(dot(c - pl, dl) / dd2, 0.0, tHit);
    float db = length(pl + dl * tq - c);
    // A bubble has zero radius at birth and at the surface.
    if (rad < 0.005 * uSize) continue;
    float inb = 1.0 - smoothstep(rad * 0.8, rad, db);
    bub += inb * (0.2 + 0.8 * smoothstep(rad * 0.4, rad * 0.95, db));
  }
  col += vec3(0.85, 0.96, 1.0) * min(bub, 1.0) * 0.45;

  // ---- put it together ----
  float lift = clamp((vWorld.y - uCentre.y) / uSize + 0.5, 0.0, 1.0);
  col *= mix(vec3(0.62, 0.78, 0.90), vec3(1.0), smoothstep(0.0, 0.75, lift)); // darker toward the bottom
  // The dimple reads as depth: bluer and darker toward the throat, with the foam arms on top.
  float dipN = clamp(-s0 / max(uDip, 1e-3), 0.0, 1.0) * face;
  col *= mix(vec3(1.0), vec3(0.08, 0.31, 0.60), dipN);
  col *= mix(vec3(1.0), vec3(0.06, 0.36, 0.70), om2 * om2); // depth colour gathers at the edges
  col = mix(col, refl, F);
  vec3 xs = xr - uOff;
  vec3 rs3 = xs - uAxis * dot(xs, uAxis);
  float rs = length(rs3);
  float armS = arms(atan(dot(rs3, uB2), dot(rs3, uB1)), rs, 1.0) * face
    * smoothstep(0.06, 0.2, rs) * (1.0 - smoothstep(0.5, 0.92, rs));
  col = mix(col, vec3(0.92, 0.98, 1.0), clamp(armS, 0.0, 1.0) * 0.48 * clamp(uSwirl, 0.0, 1.0));
  // A glint from the panel that stays alive on the ripples.
  vec3 Lk = normalize(vec3(0.0, uHalf.y, 0.0) - vWorld);
  float sd = max(dot(reflect(V, N), Lk), 0.0);
  float sd2 = sd * sd;
  float sd8 = sd2 * sd2 * sd2 * sd2;
  col += vec3(1.0, 0.98, 0.94) * (pow(sd8, 8.0) * 0.8 + sd8 * 0.05);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const dropVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const dropFragment = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float NV = clamp(dot(N, V), 0.0, 1.0);
  float om = 1.0 - NV;
  float F = om * om;
  // A clear lens: the room upside down inside it (light at the bottom), deep blue at the rim.
  vec3 col = vec3(0.90, 0.96, 1.0) * mix(0.70, 1.05, 1.0 - smoothstep(-0.7, 0.7, N.y));
  col = mix(col, vec3(0.08, 0.36, 0.72), F * 0.9);
  col *= mix(vec3(0.50, 0.70, 0.90), vec3(1.0), 1.0 - smoothstep(0.35, 0.95, N.y));
  vec3 H = normalize(V + normalize(vec3(0.15, 1.0, 0.35)));
  float sd = max(dot(N, H), 0.0);
  float s4 = sd * sd * sd * sd;
  float sp = pow(s4, 35.0);
  col += vec3(1.0) * sp * 1.4;
  gl_FragColor = vec4(col, clamp(0.5 + 0.45 * F + sp, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// A filled radial sheet. The centre follows the retreating cube briefly,
// then drains against the wall while the free edge curls back into the room.
const crownVertex = /* glsl */ `
uniform float uAge, uSeed, uN, uR, uH;
uniform vec3 uHalf, uCentre;
varying vec3 vWorld;
varying float vRadius;
void main() {
  float a = position.x, v = position.y;
  float grow = 1. - pow(1.-min(uAge/.105,1.),2.);
  float drain = smoothstep(.16,.72,uAge);
  float curl = grow*(1.-smoothstep(.14,.53,uAge));
  float twist = (.18+uAge*2.)*(1.-v*v);
  float c = .5+.5*sin(a*uN+uSeed*6.2832);
  float uneven = .6+.4*sin(a*3.+uSeed*17.);
  float finger = c*c*uneven;
  float radius = uR*(.32+.68*grow+.14*drain);
  float edge = smoothstep(.36,1.,v);
  float r = v*radius*(1.+edge*(.09*sin(a*5.+uSeed*23.)+.08*sin(3.*a+uSeed)));
  r += uH*curl*(.58*finger+.17)*edge*edge;
  float h = .025 + .046*(1.-v*v) + curl*uH*pow(v,5.)*(.19+.89*finger);
  h += .022*v*(1.-drain)*sin(3.*a+twist*4.+v*8.-uAge*12.);
  vec3 p = vec3(r*cos(a+twist),r*sin(a+twist),max(.006,h));
  vec3 delta = uCentre-modelMatrix[3].xyz;
  float join = (1.-smoothstep(.0,.67,v))*(1.-smoothstep(.16,.44,uAge));
  vec3 w = (modelMatrix*vec4(p,1.)).xyz + delta*join*min(.86,.77/max(.01,length(delta)));
  w.y -= drain*.32*(1.-.45*v);
  vWorld = clamp(w,-uHalf+.003,uHalf-.003);
  vRadius = v;
  gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
`;

const crownFragment = /* glsl */ `
uniform float uAge;
uniform vec3 uHalf;
uniform vec2 uPanel;
varying vec3 vWorld;
varying float vRadius;
${roomGlsl}
void main() {
  vec3 V=normalize(vWorld-cameraPosition);
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  // Fine moving folds keep the draining film reflective between crests.
  N=normalize(N+.085*sin(vWorld.yzx*17.+sin(vWorld.zxy*14.)-uAge*10.));
  N=faceforward(N,V,N);
  float grazing=1.-clamp(-dot(N,V),0.,1.);
  vec3 R=reflect(V,N);
  vec3 transmitted=roomColor(vWorld,refract(V,N,1./1.33));
  vec3 col=transmitted*vec3(.16,.58,.8)+vec3(.012,.1,.18);
  col=mix(col,roomColor(vWorld,R)*vec3(.76,.93,1.),.09+.67*pow(grazing,4.));
  float lip=smoothstep(.92,1.,vRadius);
  col+=vec3(.67,.91,1.)*(.34*lip+.7*pow(max(0.,R.y),24.));
  float alpha=(.86+.12*lip)*(1.-smoothstep(.34,.88,uAge));
  gl_FragColor=vec4(col,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const decalVertex = /* glsl */ `
attribute vec4 aData; // age 0..1, unused, seed, strength
varying vec2 vUv;
varying vec4 vData;
void main() {
  vUv = uv;
  vData = aData;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  if (aData.x >= 1.0) gl_Position = vec4(2.0); // dead: no fragments at all
}
`;

// Wet wall: no outline. The film darkens the surface a little and carries a soft gloss.
const decalFragment = /* glsl */ `
varying vec2 vUv;
varying vec4 vData;
void main() {
  float age = vData.x;
  if (age >= 1.0) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float s = vData.z;
  float edge = 0.72 + 0.06 * sin(ang * 3.0 + s * 40.0) + 0.04 * sin(ang * 5.0 + s * 91.0) + 0.03 * sin(ang * 9.0 + s * 23.0);
  edge *= mix(0.6, 1.0, smoothstep(0.0, 0.04, age)) * mix(1.0, 0.6, smoothstep(0.35, 1.0, age));
  float sd = r - edge;
  float body = 1.0 - smoothstep(-0.14, 0.04, sd);
  float fade = smoothstep(0.0, 0.02, age) * (1.0 - smoothstep(0.45, 1.0, age));
  // Gloss: a broad soft sheen across the upper part of the film and one small glint.
  vec2 gp = p - vec2(-0.16, 0.20) * edge;
  float glint = exp(-dot(gp, gp) / 0.010);
  float sheen = exp(-(p.y - 0.25) * (p.y - 0.25) / 0.05) * (0.5 + 0.5 * sin(p.x * 7.0 + s * 50.0));
  float gloss = clamp(glint * 0.8 + sheen * 0.22, 0.0, 1.0) * body;
  vec3 col = mix(vec3(0.36, 0.41, 0.47), vec3(1.0), gloss);
  float a = (body * 0.17 + gloss * 0.4) * fade;
  gl_FragColor = vec4(col, clamp(a * vData.w, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default {
  id: 'water',
  label: 'Water',
  order: 1,
  create({ scene, size, radius, half, feel, quality: quality0, shake }) {
    // A wobbly body, light to throw, that sinks into walls before it springs back.
    feel.restitution = 0.35;
    feel.jellyFreq = 11;
    feel.jellyDamp = 0.13;
    feel.squash = 1.35;
    feel.stretch = 0.085;
    feel.maxStrain = 0.55;
    feel.sink = 0.15;
    feel.wallFriction = 0.35;
    feel.mass = 0.85;
    feel.grabResponse = 1.1;

    const color = new THREE.Color(0.24, 0.62, 0.92);

    // ---------- the body ----------
    // The vortex needs vertices across the face, including its centre.
    const geometry = denseRoundedBox(size, radius, quality0 === 0 ? 30 : 40);
    const bubbles = Array.from({ length: BUBBLES }, () => new THREE.Vector4(0, 0, 0, 0));
    const uniforms = {
      uHalf: { value: new THREE.Vector3().copy(half) },
      uPanel: { value: new THREE.Vector2(0.6, 0.56) },
      uCentre: { value: new THREE.Vector3() },
      uPenPos: { value: new THREE.Vector3() },
      uPenNeg: { value: new THREE.Vector3() },
      uSurge: { value: new THREE.Vector4(0,0,0,0) },
      uInvModel: { value: new THREE.Matrix4() },
      uSize: { value: size },
      uWaveT: { value: 0 },
      uSlosh: { value: 0 },
      uAxis: { value: new THREE.Vector3(0, 1, 0) },
      uB1: { value: new THREE.Vector3(1, 0, 0) },
      uB2: { value: new THREE.Vector3(0, 0, 1) },
      uOff: { value: new THREE.Vector3() },
      uTilt: { value: new THREE.Vector3() },
      uDip: { value: 0.2 },
      uMouth: { value: 0.65 },
      uPhase: { value: 0 },
      uSwirl: { value: 0.8 },
      uBub: { value: bubbles },
    };
    let tier: number = quality0;
    const material = new THREE.ShaderMaterial({
      uniforms,
      defines: { STEPS: ROOT_STEPS[tier], BUBS: BUBBLES },
      vertexShader: bodyVertex,
      fragmentShader: bodyFragment,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; // the vertex shader moves it

    // ---------- droplets ----------
    const dropGeo = new THREE.IcosahedronGeometry(1, 1);
    const dropMat = new THREE.ShaderMaterial({ vertexShader: dropVertex, fragmentShader: dropFragment, transparent: true });
    const drops = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
    drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    drops.frustumCulled = false;
    drops.count = 0;
    drops.renderOrder = 3;
    scene.add(drops);
    const dPos = new Float32Array(MAX_DROPS * 3);
    const dVel = new Float32Array(MAX_DROPS * 3);
    const dRad = new Float32Array(MAX_DROPS);
    const dAge = new Float32Array(MAX_DROPS);
    let dropCount = 0;

    // ---------- the splash crowns ----------
    const crownGeo = new THREE.BufferGeometry();
    {
      const pos = new Float32Array((CROWN_SEG + 1) * CROWN_ROWS * 3);
      const idx: number[] = [];
      for (let j = 0; j < CROWN_ROWS; j++) {
        for (let i = 0; i <= CROWN_SEG; i++) {
          const o = (j * (CROWN_SEG + 1) + i) * 3;
          pos[o] = (i / CROWN_SEG) * Math.PI * 2;
          pos[o + 1] = j / (CROWN_ROWS - 1);
        }
      }
      for (let j = 0; j < CROWN_ROWS - 1; j++) {
        for (let i = 0; i < CROWN_SEG; i++) {
          const a = j * (CROWN_SEG + 1) + i;
          const c = a + CROWN_SEG + 1;
          idx.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
      crownGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      crownGeo.setIndex(idx);
    }
    const crowns = Array.from({ length: CROWNS }, () => {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uHalf: uniforms.uHalf, uPanel: uniforms.uPanel, uCentre: uniforms.uCentre, uAge: { value: 1 }, uSeed: { value: 0 }, uN: { value: 10 }, uR: { value: 0.4 }, uH: { value: 0.2 } },
        vertexShader: crownVertex,
        fragmentShader: crownFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(crownGeo, mat);
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 3;
      scene.add(m);
      return { mesh: m, mat, age: 1, shed: true, speed: 0, normal: new THREE.Vector3(), tangent: new THREE.Vector3() };
    });
    let crownNext = 0;

    // ---------- wet patches ----------
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    const decalData = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS * 4), 4);
    decalData.setUsage(THREE.DynamicDrawUsage);
    decalGeo.setAttribute('aData', decalData);
    const decalMat = new THREE.ShaderMaterial({
      vertexShader: decalVertex,
      fragmentShader: decalFragment,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const decals = new THREE.InstancedMesh(decalGeo, decalMat, MAX_DECALS);
    decals.frustumCulled = false;
    decals.renderOrder = 2;
    const decalAge = new Float32Array(MAX_DECALS).fill(1);
    const decalLife = new Float32Array(MAX_DECALS).fill(1);
    const decalSurf = new Int8Array(MAX_DECALS).fill(-1);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_DECALS; i++) {
      decals.setMatrixAt(i, zero);
      decalData.setXYZW(i, 1, 0, 0, 0);
    }
    scene.add(decals);
    let decalNext = 0;
    let decalsAlive = 0;

    // ---------- scratch and state ----------
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qInv = new THREE.Quaternion();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const v3 = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);
    const FWD = new THREE.Vector3(0, 0, 1);
    const ZERO = new THREE.Vector3();
    const axisW = new THREE.Vector3(0, 0, 1);
    const prevVel = new THREE.Vector3();
    const tilt = new THREE.Vector3(); // the slosh: slope of the free surface, world x/y
    const tiltVel = new THREE.Vector3();
    const cool = new Float32Array(6); // one per surface, in SURFACES order
    let swirl = 0.8;
    let sinkEnv = 0;
    let surgeAge = 1, surgePower = 0;
    let slosh = 0;
    let precess = 0;
    let bubT = 0;
    // Accumulate at each bubble's angular velocity. Scaling a wrapped phase by
    // a fractional rate would teleport bubbles each time the vortex wraps.
    const bubbleAngles = new Float64Array(BUBBLES);
    let dropCap = DROP_CAP[tier];

    const addDecal = (point: THREE.Vector3, normal: THREE.Vector3, diameter: number, life: number, strength: number) => {
      if (point.z > half.z - 0.01) return; // nothing to wet at or beyond the open front
      const surf = normal.x > 0.5 ? 0 : normal.x < -0.5 ? 1 : normal.y > 0.5 ? 2 : normal.y < -0.5 ? 3 : 4;
      // Keep it to a few patches per surface, none of them huge.
      let live = 0;
      for (let j = 0; j < MAX_DECALS; j++) if (decalSurf[j] === surf && decalAge[j] < 1) live++;
      if (live >= 10) return;
      diameter = Math.min(diameter, size * 1.3);
      const i = decalNext;
      decalNext = (decalNext + 1) % MAX_DECALS;
      decalSurf[i] = surf;
      q.setFromUnitVectors(FWD, normal);
      // Spin them about the wall normal so no two look alike.
      qInv.setFromAxisAngle(FWD, Math.random() * Math.PI * 2);
      q.multiply(qInv);
      v3.copy(point).addScaledVector(normal, 0.003);
      scl.set(diameter, diameter, 1);
      m4.compose(v3, q, scl);
      decals.setMatrixAt(i, m4);
      decals.instanceMatrix.needsUpdate = true;
      decalAge[i] = 0;
      decalLife[i] = life;
      decalData.setXYZW(i, 0, 1, Math.random(), strength);
      decalData.needsUpdate = true;
      decalsAlive = MAX_DECALS; // rescan
    };

    const addDrop = (px: number, py: number, pz: number, vx: number, vy: number, vz: number, r: number) => {
      if (dropCount >= dropCap) return;
      const i = dropCount++;
      dPos[i * 3] = px; dPos[i * 3 + 1] = py; dPos[i * 3 + 2] = pz;
      dVel[i * 3] = vx; dVel[i * 3 + 1] = vy; dVel[i * 3 + 2] = vz;
      dRad[i] = r;
      dAge[i] = 0;
    };

    const killDrop = (i: number) => {
      const j = --dropCount;
      if (i === j) return;
      dPos[i * 3] = dPos[j * 3]; dPos[i * 3 + 1] = dPos[j * 3 + 1]; dPos[i * 3 + 2] = dPos[j * 3 + 2];
      dVel[i * 3] = dVel[j * 3]; dVel[i * 3 + 1] = dVel[j * 3 + 1]; dVel[i * 3 + 2] = dVel[j * 3 + 2];
      dRad[i] = dRad[j];
      dAge[i] = dAge[j];
    };

    /** A contact on a real wall (never the open front). `tangent` is the slide along it. */
    const splash = (normal: THREE.Vector3, point: THREE.Vector3, speed: number, tangent: THREE.Vector3) => {
      const s = Math.min(speed, 7);
      if (s > 0.8) addDecal(point, normal, size * (0.7 + 0.07 * s), 3.2 + 0.3 * s, Math.min(1, 0.45 + 0.12 * s));
      if (s > 1.2) {
        // A hard hit: the water leaves as a sheet. It sheds its drops when it tears (updateCrowns).
        const c = crowns[crownNext];
        crownNext = (crownNext + 1) % CROWNS;
        surgeAge = 0;
        surgePower = Math.min(1,s/4);
        uniforms.uSurge.value.set(normal.x,normal.y,normal.z,0);
        c.age = 0;
        c.shed = false;
        c.speed = s;
        c.normal.copy(normal);
        c.tangent.copy(tangent);
        c.mesh.position.copy(point);
        c.mesh.quaternion.setFromUnitVectors(FWD, normal);
        c.mesh.visible = true;
        const u = c.mat.uniforms;
        u.uAge.value = 0;
        u.uSeed.value = Math.random();
        u.uN.value = 8 + Math.floor(Math.random() * 4); // 8-11 fingers
        u.uR.value = size * (.54 + .036 * s);
        u.uH.value = size * Math.min(0.55, 0.18 + 0.065 * s);
        if (s > 2.5) shake(Math.min(0.6, (s - 2.5) * 0.14));
      } else {
        // A gentle touch: a few small beads roll off the contact.
        v1.set(normal.y, normal.z, normal.x);
        v2.crossVectors(normal, v1);
        const n = 3 + Math.floor(s * 4);
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const off = size * 0.4;
          const out = 0.4 + 0.6 * s * Math.random();
          addDrop(
            point.x + (v1.x * ca + v2.x * sa) * off + normal.x * 0.03,
            point.y + (v1.y * ca + v2.y * sa) * off + normal.y * 0.03,
            point.z + (v1.z * ca + v2.z * sa) * off + normal.z * 0.03,
            (v1.x * ca + v2.x * sa) * out + normal.x * 0.4 * s,
            (v1.y * ca + v2.y * sa) * out + normal.y * 0.4 * s,
            (v1.z * ca + v2.z * sa) * out + normal.z * 0.4 * s,
            size * (0.014 + 0.018 * Math.random()),
          );
        }
      }
    };

    const updateCrowns = (dt: number) => {
      for (const c of crowns) {
        if (!c.mesh.visible) continue;
        c.age += dt;
        const u = c.mat.uniforms;
        u.uAge.value = c.age;
        if (!c.shed && c.age >= 0.105) {
          // The sheet tears: each tall finger pinches off a large drop, the rest goes to mist.
          c.shed = true;
          const s = c.speed;
          const N = u.uN.value as number;
          const seed = u.uSeed.value as number;
          const R = u.uR.value as number;
          const H = u.uH.value as number;
          const n = c.normal;
          const pt = c.mesh.position;
          const lift = 0.5 * s * Math.abs(n.x + n.z); // off a wall they are thrown up a little, then fall
          for (let k = 0; k < N; k++) {
            const a = (Math.PI / 2 - seed * Math.PI * 2 + Math.PI * 2 * k) / N;
            const uneven = 0.6 + 0.4 * Math.sin(a * 3 + seed * 17);
            if (uneven < 0.35) continue;
            v1.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(c.mesh.quaternion);
            // Sample the same lobed edge as the sheet at full extension.
            const hgt = .025 + H * (.19 + .89*uneven);
            const reach = R*(1+.09*Math.sin(a*5+seed*23)+.08*Math.sin(3*a+seed))
              + H*(.58*uneven+.17);
            const out = (0.7 + 0.42 * s) * (0.8 + 0.4 * Math.random());
            const up = (0.6 + 0.4 * s) * uneven;
            const big = uneven * uneven * (0.5 + 0.5 * Math.random());
            addDrop(
              pt.x + v1.x * reach + n.x * hgt,
              pt.y + v1.y * reach + n.y * hgt,
              pt.z + v1.z * reach + n.z * hgt,
              v1.x * out + n.x * up + c.tangent.x * 0.3,
              v1.y * out + n.y * up + c.tangent.y * 0.3 + lift,
              v1.z * out + n.z * up + c.tangent.z * 0.3,
              size * (0.02 + 0.04 * big),
            );
          }
          const mist = [14, 24, 36][tier];
          for (let k = 0; k < mist; k++) {
            const a = Math.random() * Math.PI * 2;
            v1.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(c.mesh.quaternion);
            const hgt = H * Math.random();
            const out = (0.9 + 0.6 * s) * (0.4 + 0.9 * Math.random());
            const up = (0.5 + 0.55 * s) * Math.random();
            addDrop(
              pt.x + v1.x * (R + hgt * 0.5) + n.x * hgt,
              pt.y + v1.y * (R + hgt * 0.5) + n.y * hgt,
              pt.z + v1.z * (R + hgt * 0.5) + n.z * hgt,
              v1.x * out + n.x * up + c.tangent.x * 0.3,
              v1.y * out + n.y * up + c.tangent.y * 0.3 + lift,
              v1.z * out + n.z * up + c.tangent.z * 0.3,
              size * (.009 + .026 * Math.random() * Math.random()),
            );
          }
        }
        if (c.age > 0.88) c.mesh.visible = false;
      }
    };

    const updateDrops = (dt: number) => {
      const hx = half.x;
      const hy = half.y;
      const hz = half.z;
      for (let i = dropCount - 1; i >= 0; i--) {
        const o = i * 3;
        dAge[i] += dt;
        dVel[o + 1] -= GRAVITY * dt;
        const drag = Math.exp(-0.4 * dt);
        dVel[o] *= drag; dVel[o + 1] *= drag; dVel[o + 2] *= drag;
        let x = dPos[o] + dVel[o] * dt;
        let y = dPos[o + 1] + dVel[o + 1] * dt;
        let z = dPos[o + 2] + dVel[o + 2] * dt;
        const r = dRad[i];
        // The open front holds drops in like it holds the cube: nothing lands beyond it.
        if (z > hz - r) {
          z = hz - r;
          if (dVel[o + 2] > 0) dVel[o + 2] *= -0.25;
        }
        let landed = false;
        if (y < -hy + r * 0.5) {
          y = -hy;
          v2.set(0, 1, 0);
          landed = true;
        } else if (y > hy) {
          y = hy;
          v2.set(0, -1, 0);
          landed = true;
        } else if (Math.abs(x) > hx) {
          v2.set(-Math.sign(x), 0, 0);
          x = Math.sign(x) * hx;
          landed = true;
        } else if (z < -hz) {
          z = -hz;
          v2.set(0, 0, 1);
          landed = true;
        }
        if (landed || dAge[i] > 4) {
          // Mist is too fine to leave a mark.
          if (landed && r > size * 0.018) {
            v1.set(x, y, z);
            const floor = v2.y > 0.5;
            const d = Math.min(size * 0.5, r * (floor ? 5 + 3 * Math.random() : 4 + 2 * Math.random()));
            addDecal(v1, v2, d, floor ? 5 + 3 * Math.random() : 3 + 2 * Math.random(), 0.9);
          }
          killDrop(i);
          continue;
        }
        dPos[o] = x; dPos[o + 1] = y; dPos[o + 2] = z;
      }
      // Stretched along their flight, like real drops in the air.
      for (let i = 0; i < dropCount; i++) {
        const o = i * 3;
        v1.set(dVel[o], dVel[o + 1], dVel[o + 2]);
        const sp = v1.length();
        if (sp > 1e-4) q.setFromUnitVectors(UP, v1.multiplyScalar(1 / sp));
        else q.identity();
        const r = dRad[i];
        const st = 1 + Math.min(1.8, sp * 0.18);
        scl.set(r / Math.sqrt(st), r * st, r / Math.sqrt(st));
        v2.set(dPos[o], dPos[o + 1], dPos[o + 2]);
        m4.compose(v2, q, scl);
        drops.setMatrixAt(i, m4);
      }
      drops.count = dropCount;
      if (dropCount > 0) drops.instanceMatrix.needsUpdate = true;
    };

    const updateDecals = (dt: number) => {
      if (decalsAlive === 0) return;
      let alive = 0;
      const arr = decalData.array as Float32Array;
      for (let i = 0; i < MAX_DECALS; i++) {
        if (decalAge[i] >= 1) continue;
        decalAge[i] = Math.min(1, decalAge[i] + dt / decalLife[i]);
        arr[i * 4] = decalAge[i];
        if (decalAge[i] < 1) alive++;
      }
      decalData.needsUpdate = true;
      decalsAlive = alive;
    };

    const clearEffects = () => {
      cool.fill(0);
      surgeAge = 1;
      dropCount = 0;
      drops.count = 0;
      for (const c of crowns) {
        c.mesh.visible = false;
        c.shed = true;
      }
      const arr = decalData.array as Float32Array;
      for (let i = 0; i < MAX_DECALS; i++) {
        decalAge[i] = 1;
        decalSurf[i] = -1;
        arr[i * 4] = 1;
      }
      decalData.needsUpdate = true;
      decalsAlive = 0;
    };

    return {
      object: mesh,
      color,
      shadow: 0.6,
      caustic: 0.8,
      fixedUpdate({ dt, body }) {
        // The faster it is going, the deeper it blobs into whatever it meets. Done per
        // substep so the sink the collision sees does not depend on the display rate.
        sinkEnv = Math.max(Math.min(1, body.vel.length() / 3), sinkEnv * Math.exp(-dt * 3));
        feel.sink = Math.min(0.5, 0.15 + 0.33 * sinkEnv);
      },
      update({ dt, body, eye, reducedMotion, quality }) {
        const u = uniforms;
        if (quality !== tier) {
          tier = quality;
          dropCap = DROP_CAP[tier];
          dropCount = Math.min(dropCount, dropCap);
          material.defines.STEPS = ROOT_STEPS[tier];
          material.needsUpdate = true;
        }
        u.uHalf.value.copy(half);
        u.uPanel.value.set(Math.min(0.95, Math.max(0.58, half.x * 0.5)), 0.56);
        u.uCentre.value.copy(body.pos);
        u.uInvModel.value.copy(body.matrix).invert();

        // How far the body pokes through each wall: the body's own figure, deformation included.
        const pen = body.penetration;
        u.uPenPos.value.set(Math.max(0, pen.x), Math.max(0, pen.y), Math.max(0, pen.z));
        u.uPenNeg.value.set(Math.max(0, -pen.x), Math.max(0, -pen.y), Math.max(0, -pen.z));

        // Impacts. Bounces arrive as hits; a cube eased against a wall by a drag only ever
        // "begins" a contact. One splash per surface per cooldown, never at the open front.
        for (let i = 0; i < 6; i++) cool[i] -= dt;
        for (const hit of body.hits) {
          slosh = Math.min(1, slosh + hit.speed * 0.22);
          const i = SURFACES.indexOf(hit.surface);
          if (cool[i] > 0 || reducedMotion) continue;
          cool[i] = 0.35;
          splash(hit.normal, hit.point, hit.speed, hit.tangent);
        }
        for (let i = 0; i < 6; i++) {
          const c = body.contactList[i];
          if (reducedMotion || c.front || !c.began || cool[i] > 0 || c.speed < 0.3) continue;
          cool[i] = 0.35;
          slosh = Math.min(1, slosh + c.speed * 0.22);
          splash(c.normal, c.point, c.speed, ZERO);
        }
        surgeAge += dt;
        u.uSurge.value.w = reducedMotion ? 0 : surgePower * THREE.MathUtils.smoothstep(surgeAge,0,.085)
          * (1-THREE.MathUtils.smoothstep(surgeAge,.085,.38));
        slosh *= Math.exp(-dt * 1.1); // still rolling two seconds after a throw
        const calm = reducedMotion ? 0.3 : 1;
        u.uSlosh.value = slosh;
        u.uWaveT.value += dt * calm * (1 + 2.2 * slosh);

        // The free surface tips away from every shove and rocks back: a lightly damped spring.
        if (dt > 1e-5) {
          const gain = 0.4 * calm;
          const ax = THREE.MathUtils.clamp((body.vel.x - prevVel.x) * gain, -0.6, 0.6);
          const ay = THREE.MathUtils.clamp((body.vel.y - prevVel.y) * gain, -0.6, 0.6);
          tiltVel.x += -ax + (-64 * tilt.x - 2.1 * tiltVel.x) * dt;
          tiltVel.y += -ay + (-64 * tilt.y - 2.1 * tiltVel.y) * dt;
          tilt.x = THREE.MathUtils.clamp(tilt.x + tiltVel.x * dt, -0.22, 0.22);
          tilt.y = THREE.MathUtils.clamp(tilt.y + tiltVel.y * dt, -0.22, 0.22);
        }
        prevVel.copy(body.vel);

        // Keep the mouth visible across cube rotations. Spin tips it briefly,
        // while the tangent basis stays stable even when looking straight in.
        const spin = body.spin.length();
        const speed = body.vel.length();
        precess += dt * (reducedMotion ? 0.25 : 0.9);
        v1.subVectors(eye,body.pos).normalize();
        if (spin > 0.6) {
          v2.copy(body.spin).multiplyScalar(1 / spin);
          const along = v2.dot(axisW);
          if (along < 0) v2.negate();
          v1.addScaledVector(v2, Math.min(.32, spin / 12));
        }
        v1.normalize();
        axisW.lerp(v1, 1 - Math.exp(-dt * 3.5)).normalize();
        const target = Math.min(1.5, 0.8 + spin / 6 + speed / 6);
        swirl += (target - swirl) * (1 - Math.exp(-dt * (target > swirl ? 6 : 0.9)));
        u.uSwirl.value = swirl;
        u.uDip.value = Math.min(.55, .29 + .18 * swirl);
        u.uMouth.value = Math.min(0.7, 0.57 + 0.09 * swirl);
        const rate = reducedMotion ? 0.5 : 3.5 * swirl;
        u.uPhase.value = (u.uPhase.value + dt * rate) % (Math.PI * 200);
        qInv.copy(body.quat).invert();
        v2.crossVectors(UP, axisW).normalize();
        v3.crossVectors(axisW, v2).normalize();
        const aL = u.uAxis.value.copy(axisW).applyQuaternion(qInv);
        const b1 = u.uB1.value.copy(v2).applyQuaternion(qInv);
        const b2 = u.uB2.value.copy(v3).applyQuaternion(qInv);
        // Off-centre, and wandering with the precession.
        const oc = 0.025 * Math.cos(precess + 1.6);
        const os = 0.025 * Math.sin(precess + 1.6);
        u.uOff.value.set(b1.x * oc + b2.x * os, b1.y * oc + b2.y * os, b1.z * oc + b2.z * os);
        u.uTilt.value.copy(tilt).applyQuaternion(qInv);

        // Six fat bubbles riding the swirl just outside the air core.
        bubT += dt * calm * swirl;
        const hs = size * 0.5;
        const ph = u.uPhase.value;
        for (let i = 0; i < BUBBLES; i++) {
          const h1 = (i * 0.618 + 0.13) % 1;
          const h2 = (i * 0.377 + 0.41) % 1;
          const progress = (h1 + bubT * (.24 + .12*h2)) % 1;
          const hb = .62 - 1.18 * progress * progress;
          const rb = .12 + (.64 + .18*h2) * (1-progress);
          bubbleAngles[i] = (bubbleAngles[i] + dt * rate * (0.25 + 0.2 / (rb + 0.15))) % (2 * Math.PI);
          const ab = h2 * 6.2832 + bubbleAngles[i];
          const ca = Math.cos(ab) * rb;
          const sa = Math.sin(ab) * rb;
          const o = u.uOff.value;
          const ends = Math.min(1, (hb + 0.6) * 6, (0.65 - hb) * 6); // fade into the throat
          bubbles[i].set(
            (o.x + aL.x * hb + b1.x * ca + b2.x * sa) * hs,
            (o.y + aL.y * hb + b1.y * ca + b2.y * sa) * hs,
            (o.z + aL.z * hb + b1.z * ca + b2.z * sa) * hs,
            hs * (0.035 + 0.03 * h1) * Math.max(0, ends),
          );
        }

        // Light through the water: the room draws the caustic, livelier while it sloshes.
        this.caustic = Math.min(1, 0.8 + 0.2 * slosh + (reducedMotion ? 0 : 0.05 * Math.sin(ph * 0.5)));

        updateCrowns(dt);
        updateDrops(dt);
        updateDecals(dt);
      },
      resize() {
        // Puddles, drops and crowns were placed against the old walls: let them go.
        clearEffects();
      },
      dispose() {
        scene.remove(drops);
        scene.remove(decals);
        for (const c of crowns) {
          scene.remove(c.mesh);
          c.mat.dispose();
        }
        drops.dispose();
        decals.dispose();
        geometry.dispose();
        material.dispose();
        dropGeo.dispose();
        dropMat.dispose();
        crownGeo.dispose();
        decalGeo.dispose();
        decalMat.dispose();
      },
    };
  },
} satisfies SkinDef;
