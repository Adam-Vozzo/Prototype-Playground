/**
 * Slime: a glossy, translucent toy-slime cube. It is one sticky mass: it sags, splats flat into
 * walls and HOLDS ON (the body's adhesion), drawn as a broad neck of the cube's own mesh pulled
 * to the wall, which thins into a scalloped web as it stretches and snaps back on release.
 * Deposits on the walls merge, sag and drip; every piece shares one absorption / gloss model.
 *
 * Translucency is faked (no transmission pass): the fragment shader traces the view ray
 * through the cube in local space, tints by how much slime it crossed, and draws a few
 * layers of suspended bubbles along the way.
 */
import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import { STEP } from './types';
import type { SkinDef } from './types';

const MAX_FLECKS = 160;
const MAX_DECALS = 8;
const GRAVITY = 7;
const WALL_OFFSET = 0.004;
/** Live decals and fleck share per quality tier. */
const DECAL_CAP = [3, 5, 8];
const FLECK_SHARE = [0.45, 0.7, 1];
const SINK_DECAY = Math.exp(-STEP * 3);

/** Shared look: absorption tint, wrap light, fake studio reflections, wet highlights.
 * The cube, its neck, flecks, wall deposits and puddles all go through this. */
const SHADE = /* glsl */ `
float gGloss = 1.0;
// Thin slime is a light yellow-green, a thick slab goes deep bottle green.
vec3 slimeBody(float thick) {
  return mix(vec3(0.04, 0.40, 0.03), vec3(0.64, 0.94, 0.2), exp(-thick * 1.35));
}
vec3 slimeLit(vec3 base, vec3 N, vec3 V) {
  vec3 L = normalize(vec3(0.35, 0.9, 0.45));
  float ndl = dot(N, L) * 0.5 + 0.5;
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  vec3 col = base * (0.5 + 0.7 * ndl * ndl);
  // Light leaking round from behind.
  col += vec3(0.6, 0.9, 0.1) * pow(1.0 - ndv, 2.0) * 0.3;
  // A wet film: Fresnel reflection of the room, with the ceiling panel as a soft-edged shape.
  float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(vec3(0.5, 0.56, 0.48), vec3(0.98), smoothstep(-0.3, 0.7, R.y));
  float box = 0.0;
  if (R.y > 0.06) {
    vec2 uv = R.xz / R.y - vec2(0.2, -0.1);
    vec2 q = abs(uv) - vec2(0.62, 0.36);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12;
    box = 1.0 - smoothstep(-0.14, 0.12, sd);
  }
  col = mix(col, env, F * 0.9 * gGloss);
  col += box * (0.24 + 1.5 * F) * gGloss;
  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
  col += vec3(1.0) * (pow(ndh, 260.0) * 2.2 + pow(ndh, 30.0) * 0.1) * (0.4 + 0.6 * gGloss);
  return col;
}
`;

const CUBE_VERT = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uCenter;
uniform vec3 uPen;
uniform float uSize;
uniform float uTime;
uniform float uCalm;
uniform float uImpact;
uniform float uVol;
uniform vec4 uDrips[3]; // world root and draw length
uniform vec2 uLag;
uniform vec3 uNeckAnchor;
uniform float uNeckAmt;
uniform float uNeckK;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;
varying float vNeck;
varying float vDrawn;

void main() {
  vLocal = position;
  // uVol: goo left on the walls is missing from the cube for a while.
  vec3 wp = (modelMatrix * vec4(position * uVol, 1.0)).xyz;
  mat3 m = mat3(modelMatrix);
  vec3 n = normalize(inverse(transpose(m)) * normal);

  // Ambient jelly wobble.
  vec3 q = position / uSize;
  float t = uTime;
  float wob = sin(q.x * 7.0 + t * 1.7) * sin(q.y * 6.0 - t * 1.3) + sin(q.z * 8.0 + t * 1.1) * sin(q.x * 5.0 - t * 0.9);
  // The skin crawls down unevenly. More gel accumulates along the lower lip.
  vec3 unwarped = wp;
  wp += n * wob * (0.016 + 0.018 * uImpact) * uSize * uCalm;

  // Sag: heavier at the bottom.
  vec3 r = wp - uCenter;
  r.xz *= 1.0 + 0.18 * (-r.y / uSize);
  float skirt = smoothstep(.06, .42, -r.y / uSize);
  r.y -= skirt * uSize * (.025 + .034 * sin(10.0*q.x + 6.0*q.z + t*.7*uCalm));
  r.y *= 0.975;
  wp = uCenter + r;

  // Real folds in the underside, with a broad shoulder, a narrowing waist
  // and a heavy bulb. The same vertices return to the body after pinch-off.
  float drawn = 0.;
  for (int i=0; i<3; ++i) {
    vec3 d = (unwarped-uDrips[i].xyz)/uSize;
    float k = uDrips[i].w / uSize;
    float span = .16 + .018*float(i);
    float a = length(d) / span;
    if (a >= .95) continue;
    float stem = 1.-smoothstep(.04,.95,a);
    float bulb = 1.-smoothstep(.12,.36,a);
    float height = k*(.75*stem + .25*bulb);
    float pinch = smoothstep(.07,.26,k)*stem*(.86-.74*bulb);
    wp.xz -= d.xz*uSize*pinch;
    wp.xz += uLag*height;
    wp.y -= uSize * height;
    // Differentiate the draw profile for continuous highlights across
    // the bent lip. A flat underside normal would leave the tip unlit.
    float x = clamp((a-.04)/.91,0.,1.);
    float y = clamp((a-.12)/.24,0.,1.);
    float slope = 6.*k/span*(.75*x*(1.-x)/.91+.25*y*(1.-y)/.24);
    vec3 outward = d / max(length(d),.0001);
    n = normalize(n + abs(n.y)*slope*(outward-n*dot(n,outward)));
    drawn = max(drawn,smoothstep(.0,.045,height));
  }

  // Bulge sideways where the body is pressed into a wall (volume has to go somewhere).
  float deform = 0.0;
  float mush = 1.7 + 2.5 * uImpact;
  if (uPen.x != 0.0) {
    float wallDist = uHalf.x - sign(uPen.x) * wp.x;
    float f = (1.0 - smoothstep(0.0, uSize * 0.75, wallDist)) * abs(uPen.x) / uSize;
    wp.yz += (wp.yz - uCenter.yz) * f * mush;
    deform += f;
  }
  if (uPen.y != 0.0) {
    float wallDist = uHalf.y - sign(uPen.y) * wp.y;
    float f = (1.0 - smoothstep(0.0, uSize * 0.75, wallDist)) * abs(uPen.y) / uSize;
    wp.xz += (wp.xz - uCenter.xz) * f * mush;
    deform += f;
  }
  if (uPen.z != 0.0) {
    float wallDist = uHalf.z - sign(uPen.z) * wp.z;
    float f = (1.0 - smoothstep(0.0, uSize * 0.75, wallDist)) * abs(uPen.z) / uSize;
    wp.xy += (wp.xy - uCenter.xy) * f * mush;
    deform += f;
  }

  // Draw a broad web from the same mesh as the body. Using the current
  // direction to the anchor keeps the web on the near side as the cube rolls.
  float neck=0.;
  if (uNeckAmt!=0.) {
    vec3 delta=uNeckAnchor-uCenter;
    float len=max(.001,length(delta));
    vec3 axis=delta/len;
    vec3 rel=wp-uCenter;
    vec3 radial=rel-axis*dot(rel,axis);
    vec3 unit=normalize(radial+.0001*axis);
    // Three scallops stretch at different rates around the same waist.
    vec3 lobes=unit*(unit*unit-.5);
    float lobe=dot(lobes,vec3(1.2,-1.4,1.));
    float spread=.99-.15*uNeckK+.09*lobe;
    float d=length(normalize(rel)-axis);
    float f=1.-smoothstep(.16,spread,d);
    float pull=uNeckAmt*smoothstep(.35,.67,len);
    float waist=4.*f*(1.-f);
    float pinch=(.48+.27*uNeckK-.13*lobe)*waist;
    wp+=axis*(len-dot(rel,axis))*f*pull;
    wp-=radial*(pinch+.09*f)*pull;
    wp+=cross(axis,radial)*.36*pull*waist;
    wp.y-=waist*pull*min(.16,.10*len);
    neck=clamp(f*pull,0.,1.);
    n=normalize(mix(n,unit,max(0.,pull)*smoothstep(.0,.44,f)*(1.-smoothstep(.85,1.,f))));
  }

  // Flatten against the room (and against the glass at the open front).
  vec3 before = wp;
  float e = 0.006;
  wp = clamp(wp, -uHalf + e, uHalf - e);
  deform += length(wp - before) * 40.0;

  vFlat = clamp(deform * 2.5, 0.0, 1.0);
  vNeck = neck;
  vDrawn = drawn;
  vWorld = wp;
  vNormal = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`;

const CUBE_FRAG = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uLocalEye;
uniform vec3 uCenter;
uniform float uSize;
uniform float uTime;
uniform float uCalm;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;
varying float vNeck;
varying float vDrawn;
${SHADE}
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main() {
  vec3 V = normalize(uEye - vWorld);
  vec3 N = normalize(vNormal);
  // Where the mesh was splatted, the true surface normal comes from the geometry.
  vec3 Ng = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(Ng, V) < 0.0) Ng = -Ng;
  N = normalize(mix(N, Ng, max(vFlat, .42*vNeck)));
  // Wet, slightly uneven surface.
  vec3 q = vLocal / uSize;
  float t = uTime * (0.3 + 0.7 * uCalm);
  N = normalize(N + 0.07 * vec3(sin(q.y * 11.0 + t), sin(q.z * 10.0 + t * 1.3), sin(q.x * 12.0 - t * 0.8)));
  // The drawn-out neck has no true normals: keep them facing the eye so it never whites out.
  N = normalize(N + V * vNeck * 0.7);
  // Wherever the shading normal ends up facing away from the eye (stretched or folded goo),
  // trust the geometry instead: a normal that grazes the view whites out in the Fresnel term.
  N = normalize(mix(Ng, N, smoothstep(0.0, 0.25, dot(N, V))));

  // March the view ray through the cube in its own space: how much slime did we cross?
  vec3 ro = vLocal;
  vec3 rd = normalize(vLocal - uLocalEye);
  rd += vec3(1e-5);
  float h = uSize * 0.5;
  vec3 tx = (sign(rd) * h - ro) / rd;
  float tExit = max(min(tx.x, min(tx.y, tx.z)), 0.0);
  float thick = clamp(tExit / uSize, 0.0, 1.8);
  // Splatted goo has left the box the ray is traced through: keep it juicy.
  thick = mix(thick, max(thick, 0.75), vFlat);
  // The neck is a thin stretch of the same stuff: it lets more light through.
  thick = mix(thick, 0.32, max(vNeck,vDrawn));
  // The heart of the block is the deepest, darkest part, but only gently so.
  float core = length(ro + rd * tExit * 0.5) / uSize;
  vec3 base = slimeBody(0.08 + thick + 0.35 * (1.0 - smoothstep(0.05, 0.55, core)) * (1.0 - vFlat) * (1.0 - max(vNeck,vDrawn)));
  // Lit from the ceiling panel: light soaks in from the top and thins out on the way down.
  base *= 0.86 + 0.3 * clamp((vWorld.y - uCenter.y) / uSize + 0.5, 0.0, 1.0);

  // Suspended bubbles, three depths, drawn as little lenses: they darken what is behind
  // them, catch light along the lower rim and carry a small glint on top. Deeper ones are
  // dimmer and take on the colour of the slime in front of them.
  vec3 bub = vec3(0.0);
  float bubDark = 1.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float d = (0.14 + 0.2 * fi) * uSize;
    if (d > tExit - 0.04 * uSize) continue;
    vec3 g = (ro + rd * d) / uSize * (3.4 - fi * 0.4) + vec3(fi * 7.3, -t * 0.11 + fi * 3.1, fi * 1.7);
    vec3 cell = floor(g);
    vec3 f = fract(g);
    float r1 = hash3(cell);
    if (r1 < 0.66) continue;
    float r2 = hash3(cell + 13.7);
    float r3 = hash3(cell + 31.1);
    float r4 = hash3(cell + 5.3);
    float rad = 0.04 + 0.26 * r2 * r2;
    vec3 c = vec3(0.5) + (vec3(r4, r1 * 2.9 - 1.9, r3) - 0.5) * 2.0 * (0.46 - rad);
    vec3 v = c - f;
    vec3 rel = -(v - rd * dot(v, rd)) / rad;
    float x = length(rel);
    if (x > 1.0) continue;
    float disc = 1.0 - smoothstep(0.86, 1.0, x);
    vec3 hd = normalize(vec3(-0.4, 0.8, 0.3));
    hd = normalize(hd - rd * dot(hd, rd));
    float low = clamp(dot(rel / max(x, 1e-3), -hd), 0.0, 1.0);
    float crescent = disc * smoothstep(0.5, 0.92, x) * low * low;
    float ring = disc * pow(x, 6.0);
    float glint = 1.0 - smoothstep(0.06, 0.2, length(rel - hd * 0.52));
    float fade = exp(-d * 3.2 / uSize);
    bubDark *= 1.0 - 0.22 * disc * fade;
    bub += (vec3(0.8, 1.0, 0.45) * (ring * 0.2 + crescent * 0.7) + vec3(0.8, 1.0, 0.6) * glint * 0.4) * fade;
  }
  base *= bubDark;

  gGloss = (1.0 - 0.65 * max(vFlat, .42*vNeck)) * (1.0 - 0.7 * vNeck);
  vec3 col = slimeLit(base + bub * 0.5 * (0.35 + base), N, V);
  // Soft ground contact: a touch deeper underneath.
  col *= 0.86 + 0.14 * smoothstep(-0.6, 0.3, N.y);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const FLECK_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying float vThick;
void main() {
  mat4 mm = modelMatrix * instanceMatrix;
  // In flight a fleck is stretched along z (its velocity): pinch the trailing end to a teardrop.
  float tear = clamp(length(instanceMatrix[2].xyz) / max(length(instanceMatrix[0].xyz), 1e-6) - 1.0, 0.0, 1.0);
  vec3 p = position;
  p.xy *= 1.0 - tear * 0.8 * (1.0 - smoothstep(-1.0, 0.35, p.z));
  vec4 w = mm * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(inverse(transpose(mat3(mm))) * normal);
  // Settled drops are viewed at a grazing angle. Their path through the
  // meniscus stays substantial even when the lighting normal points up.
  float flatness = 1.0 - smoothstep(0.2, 0.65, length(mm[2].xyz) / max(length(mm[0].xyz), 1e-6));
  vThick = 1.0 + flatness;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FLECK_FRAG = /* glsl */ `
uniform vec3 uEye;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vThick;
${SHADE}
void main() {
  vec3 V = normalize(uEye - vWorld);
  vec3 N = normalize(vNormal);
  if (dot(N, V) < 0.0) N = -N;
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  // Same absorption as the cube: you look through more of a drop at its middle.
  float pooled = max(0.0, vThick - 1.0);
  float path = (0.06 + 1.15 * ndv * ndv) * min(1.0, vThick) + pooled * 0.77;
  gGloss = 1.0 - pooled * 0.45;
  vec3 col = slimeLit(slimeBody(path), N, V);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * A deposit on a wall or the floor: one signed distance field per decal. Everything that only
 * depends on the decal (its satellite drops, how far each drip has run, how much it has
 * sagged) is worked out once per vertex here, so the fragment shader does no hashing or trig
 * beyond one atan.
 */
const DECAL_VERT = /* glsl */ `
attribute vec4 aInfo; // seed, age, life, strength
attribute vec2 aMore; // drips (1 on a wall, 0 on floor / ceiling), mass (hits merged into it)
varying vec2 vP;
varying vec4 vInfo;
varying vec3 vMore; // drips, sag, grow
varying vec3 vWorld;
varying vec3 vT;
varying vec3 vB;
varying vec3 vN;
varying vec4 vDripX;
varying vec4 vDripL;
varying vec4 vDripW;
varying vec4 vSatX;
varying vec4 vSatY;
varying vec4 vSatR;
float hash1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
void main() {
  float seed = aInfo.x;
  float age = aInfo.y;
  float str = aInfo.w;
  float drip = aMore.x;
  float grow = 1.0 - exp(-age * 14.0);
  // A big deposit slumps: a heavy belly forms under it and its drips run further.
  float sag = drip * clamp((aMore.y - 1.0) * 0.5 + (str - 0.6) * 0.6, 0.0, 1.0) * (1.0 - exp(-age * 0.45));
  float da = max(age - 0.2, 0.0);
  vec4 dx, dl, dw, sx, sy, sr;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float sp = 0.45 + 0.55 * hash1(fi + seed * 11.0);
    dx[i] = (hash1(fi * 5.7 + seed * 3.0) - 0.5) * 1.1 * str;
    dl[i] = (1.0 - exp(-da * 0.5 * sp)) * 1.3 * sp * str * (1.0 + 0.6 * sag);
    dw[i] = 0.05 + 0.045 * hash1(fi * 2.3 + seed * 5.0);
    float an = seed * 40.0 + fi * 1.9;
    float rr = (0.98 + 0.22 * hash1(fi + seed * 7.0)) * str * grow;
    sx[i] = cos(an) * rr;
    sy[i] = sin(an) * rr;
    sr[i] = (0.035 + 0.07 * hash1(fi * 3.1 + seed)) * grow;
  }
  vDripX = dx; vDripL = dl; vDripW = dw; vSatX = sx; vSatY = sy; vSatR = sr;
  vInfo = aInfo;
  vMore = vec3(drip, sag, grow);
  vec2 pl = vec2(position.x * 2.9, mix(position.y * 2.9, position.y * 4.4 - 0.75, drip));
  vP = pl;
  mat3 im = mat3(instanceMatrix);
  vT = normalize(im[0]);
  vB = normalize(im[1]);
  vN = normalize(im[2]);
  vec4 w = modelMatrix * instanceMatrix * vec4(pl, 0.0, 1.0);
  vWorld = w.xyz;
  gl_Position = aInfo.z > 0.0 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const DECAL_FRAG = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uEye;
varying vec2 vP;
varying vec4 vInfo;
varying vec3 vMore;
varying vec3 vWorld;
varying vec3 vT;
varying vec3 vB;
varying vec3 vN;
varying vec4 vDripX;
varying vec4 vDripL;
varying vec4 vDripW;
varying vec4 vSatX;
varying vec4 vSatY;
varying vec4 vSatR;
${SHADE}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdf(vec2 p) {
  float seed = vInfo.x;
  float str = vInfo.w;
  float grow = vMore.z;
  float a = atan(p.y, p.x);
  float lob = 0.80 + 0.1 * sin(a * 3.0 + seed * 6.3) + 0.07 * sin(a * 5.0 + seed * 17.0) + 0.04 * sin(a * 9.0 + seed * 31.0);
  float d = length(p) - lob * str * grow;
  for (int i = 0; i < 4; i++) {
    d = smin(d, length(p - vec2(vSatX[i], vSatY[i])) - vSatR[i], 0.07);
  }
  if (vMore.x > 0.5) {
    // The slumped belly, then the runs.
    d = smin(d, length(p + vec2(0.0, vMore.y * 0.42 * str)) - 0.66 * str * grow, 0.12);
    for (int i = 0; i < 4; i++) {
      float w = vDripW[i];
      float len = vDripL[i];
      vec2 top = vec2(vDripX[i], -0.3 * str);
      vec2 qq = p - top;
      qq.y += clamp(-qq.y, 0.0, len);
      float cap = length(qq) - w;
      float bulb = length(p - top + vec2(0.0, len)) - w * 1.7;
      d = smin(d, smin(cap, bulb, 0.05), 0.06);
    }
  }
  return d;
}
void main() {
  if (abs(vWorld.x) > uHalf.x + 0.01 || abs(vWorld.y) > uHalf.y + 0.01 || abs(vWorld.z) > uHalf.z + 0.01) discard;
  vec2 p = vP;
  float str = vInfo.w;
  float sag = vMore.y;
  float r = length(p);
  // Cheap bounds first: most of the quad is empty …
  bool nearBlob = r < 1.3 * str + 0.25;
  bool nearDrip = vMore.x > 0.5 && p.y < 0.0 && abs(p.x) < 0.6 * str + 0.25;
  if (!nearBlob && !nearDrip) discard;
  // … and the middle of the deposit is simply full: no field to evaluate there.
  float d = -0.2;
  if (r > 0.59 * str * vMore.z - 0.2) {
    d = sdf(p);
    if (d > 0.1) discard;
  }
  // The slope of the surface only matters in the rim (and for the shadow just outside it).
  vec2 g = vec2(0.0);
  if (d > -0.14) {
    float e = 0.02;
    g = vec2(sdf(p + vec2(e, 0.0)) - d, sdf(p + vec2(0.0, e)) - d) / e;
  }
  // Height of the goo: a rounded meniscus at the rim, thickest in the middle of the blob and
  // in the heavy lower edge of a deposit that has slumped. Thin runs stay thin.
  float h = clamp(-d / 0.14, 0.0, 1.0);
  float prof = sqrt(h * (2.0 - h));
  float dome = 1.0 - 0.6 * clamp(r / (1.1 * str + 0.01), 0.0, 1.0);
  dome *= dome;
  float heavy = 1.0 + 0.8 * sag * (1.0 - smoothstep(-1.0, 0.1, p.y / str));
  float thick = prof * (0.3 + 1.5 * str * dome) * heavy;
  vec3 nl = normalize(vec3(g * (1.0 - h) * 1.6 + p * 0.1 * h, 1.0));
  vec3 N = normalize(vT * nl.x + vB * nl.y + vN * nl.z);
  vec3 V = normalize(uEye - vWorld);
  gGloss = 0.55;
  // The same absorption and gloss as the cube; thin goo lets the white wall through.
  vec3 col = slimeLit(slimeBody(0.06 + thick * 1.25), N, V);
  float aa = fwidth(d) + 0.002;
  float mask = 1.0 - smoothstep(-aa, aa, d);
  // A faint shadow thrown down and to the right lifts the goo off the wall.
  float sh = 0.2 * (1.0 - smoothstep(0.0, 0.1, d)) * (0.3 + 0.7 * clamp(dot(normalize(g + 1e-5), vec2(0.35, -0.94)), 0.0, 1.0));
  col = mix(vec3(0.02, 0.07, 0.01), col, mask);
  float alpha = max(mask * mix(0.6, 0.97, 1.0 - exp(-thick * 4.5)), sh * (1.0 - mask));
  float lifeT = vInfo.y / max(vInfo.z, 0.001);
  alpha *= 1.0 - smoothstep(0.7, 1.0, lifeT);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export default {
  id: 'slime',
  label: 'Slime',
  order: 2,
  create({ scene, size, radius, half, feel, reducedMotion, quality: startQuality, shake, cue }) {
    feel.restitution = 0.08;
    feel.squash = 1.5;
    feel.maxStrain = 0.6;
    // Viscous, not springy: one slow overshoot and it is done (fixedUpdate slows it further
    // while it is against or glued to a wall).
    feel.jellyFreq = 8.5;
    feel.jellyDamp = 0.34;
    feel.stretch = 0.07;
    feel.sink = 0.2;
    feel.wallFriction = 0.9;
    feel.posDamp = 0.38;
    feel.rotDamp = 0.42;
    feel.mass = 1.15;
    feel.grabResponse = 0.9;
    // It sticks: a soft hold that lets the cube pull a visible neck before it lets go.
    // (fixedUpdate makes the hold yield the longer it is pulled.)
    feel.adhesion = 0.3;
    feel.adhesionStretch = 1.25;
    feel.adhesionDwell = 1.1;

    const color = new THREE.Color(0x6fe01c);
    const round = Math.min(size * 0.3, Math.max(radius, size * 0.2));

    // ---- the cube ----
    const geometry = denseRoundedBox(size, round, startQuality === 0 ? 40 : 56);
    const cubeUniforms = {
      uHalf: { value: half },
      uCenter: { value: new THREE.Vector3() },
      uPen: { value: new THREE.Vector3() },
      uSize: { value: size },
      uTime: { value: 0 },
      uCalm: { value: reducedMotion ? 0.25 : 1 },
      uEye: { value: new THREE.Vector3() },
      uLocalEye: { value: new THREE.Vector3(0, 0, 5) },
      uImpact: { value: 0 },
      uVol: { value: 1 },
      uDrips: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) },
      uLag: { value: new THREE.Vector2() },
      uNeckAnchor: { value: new THREE.Vector3() },
      uNeckAmt: { value: 0 },
      uNeckK: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: cubeUniforms,
      vertexShader: CUBE_VERT,
      fragmentShader: CUBE_FRAG,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    // ---- flecks of goo ----
    const fleckGeo = new THREE.IcosahedronGeometry(1, 2);
    const fleckMat = new THREE.ShaderMaterial({
      uniforms: { uEye: cubeUniforms.uEye },
      vertexShader: FLECK_VERT,
      fragmentShader: FLECK_FRAG,
    });
    const flecks = new THREE.InstancedMesh(fleckGeo, fleckMat, MAX_FLECKS);
    flecks.frustumCulled = false;
    flecks.count = 0;
    scene.add(flecks);
    // Per fleck: px py pz vx vy vz nx ny nz r age life state(0 dead, 1 flying, 2 landed) slide
    const FS = 14;
    const fl = new Float32Array(MAX_FLECKS * FS);
    let fleckCursor = 0;

    // ---- wall and floor deposits ----
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    const decalInfo = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS * 4), 4);
    const decalMore = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DECALS * 2), 2);
    decalInfo.setUsage(THREE.DynamicDrawUsage);
    decalMore.setUsage(THREE.DynamicDrawUsage);
    decalGeo.setAttribute('aInfo', decalInfo);
    decalGeo.setAttribute('aMore', decalMore);
    const decalMat = new THREE.ShaderMaterial({
      uniforms: { uHalf: { value: half }, uEye: cubeUniforms.uEye },
      vertexShader: DECAL_VERT,
      fragmentShader: DECAL_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const decals = new THREE.InstancedMesh(decalGeo, decalMat, MAX_DECALS);
    decals.frustumCulled = false;
    scene.add(decals);
    // Per decal: which surface, where on it, its size and strength now and where they are
    // heading (a new hit on top of it makes it grow), and when it next sheds a drop.
    const dSurf = new Uint8Array(MAX_DECALS);
    const dPos = Array.from({ length: MAX_DECALS }, () => new THREE.Vector3());
    const dNormal = Array.from({ length: MAX_DECALS }, () => new THREE.Vector3(0, 0, 1));
    const dScale = new Float32Array(MAX_DECALS);
    const dScaleTo = new Float32Array(MAX_DECALS);
    const dStrTo = new Float32Array(MAX_DECALS);
    const dShed = new Float32Array(MAX_DECALS);
    const dSheds = new Uint8Array(MAX_DECALS);
    let decalCursor = 0;
    let quality: number = startQuality;

    // ---- scratch ----
    const mat4 = new THREE.Matrix4();
    const inv = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    const t1 = new THREE.Vector3();
    const t2 = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const Z = new THREE.Vector3(0, 0, 1);
    const ZERO = new THREE.Vector3();
    let sinkEnv = 0;
    let impact = 0;
    /** Fraction of the cube's volume currently left on the walls (0..0.08). */
    let lost = 0;
    let neckAmt = 0;
    let neckVel = 0;
    let peelTime = 0;
    let seed = 1234567;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const cooldown = [0, 0, 0, 0, 0, 0];

    const tangents = (n: THREE.Vector3) => {
      t1.set(n.y, n.z, n.x);
      t2.crossVectors(n, t1);
    };

    const spawnFleck = (p: THREE.Vector3, vx: number, vy: number, vz: number, r: number) => {
      const o = fleckCursor * FS;
      fleckCursor = (fleckCursor + 1) % MAX_FLECKS;
      fl[o] = p.x; fl[o + 1] = p.y; fl[o + 2] = p.z;
      fl[o + 3] = vx; fl[o + 4] = vy; fl[o + 5] = vz;
      fl[o + 9] = r;
      fl[o + 10] = 0;
      fl[o + 11] = 2.6 + rnd() * 2.2;
      fl[o + 12] = 1;
      fl[o + 13] = 0.25 + rnd() * 0.54;
    };

    const burst = (point: THREE.Vector3, normal: THREE.Vector3, slide: THREE.Vector3, speed: number, count: number) => {
      tangents(normal);
      for (let i = 0; i < count; i++) {
        const a = rnd() * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const off = size * (0.2 + rnd() * 0.28);
        v1.copy(point).addScaledVector(t1, ca * off).addScaledVector(t2, sa * off).addScaledVector(normal, 0.03);
        const out = Math.min(5,speed) * (.09 + rnd() * .23);
        const side = Math.min(5,speed) * (.22 + rnd() * .42);
        spawnFleck(
          v1,
          normal.x * out + (t1.x * ca + t2.x * sa) * side + slide.x * 0.3,
          normal.y * out + (t1.y * ca + t2.y * sa) * side + slide.y * 0.3 + 0.8 + rnd() * 1.4,
          normal.z * out + (t1.z * ca + t2.z * sa) * side + slide.z * 0.3,
          size * (0.024 + rnd() * rnd() * 0.06),
        );
      }
    };

    const placeDecal = (i: number) => {
      quat.setFromUnitVectors(Z, dNormal[i]);
      v1.copy(dPos[i]).addScaledVector(dNormal[i], WALL_OFFSET + i * 0.0004);
      mat4.compose(v1, quat, scl.set(dScale[i], dScale[i], dScale[i]));
      decals.setMatrixAt(i, mat4);
      decals.instanceMatrix.needsUpdate = true;
    };

    /** A splat lands: feed the deposit already there, or start a new one. */
    const deposit = (surface: number, point: THREE.Vector3, normal: THREE.Vector3, speed: number) => {
      const info = decalInfo.array as Float32Array;
      const more = decalMore.array as Float32Array;
      const k = Math.min(speed / 5, 1);
      for (let j = 0; j < MAX_DECALS; j++) {
        if (info[j * 4 + 2] <= 0 || dSurf[j] !== surface) continue;
        if (info[j * 4 + 1] > info[j * 4 + 2] * 0.7) continue; // already fading out
        const reach = 0.95 * dScaleTo[j] * dStrTo[j];
        if (dPos[j].distanceTo(point) > reach) continue;
        // One larger deposit: it swells, thickens and lives on.
        dScaleTo[j] = Math.min(size * 1.05, dScaleTo[j] * (1.14 + 0.1 * k));
        dStrTo[j] = Math.min(1, dStrTo[j] + 0.12 + 0.1 * k);
        more[j * 2 + 1] = Math.min(4, more[j * 2 + 1] + 1);
        decalMore.needsUpdate = true;
        info[j * 4 + 2] = info[j * 4 + 1] + 11 + rnd() * 3;
        dSheds[j] = Math.min(3, dSheds[j] + 1);
        if (dShed[j] <= 0) dShed[j] = 1.6 + rnd() * 2;
        return;
      }
      const cap = DECAL_CAP[quality];
      const i = decalCursor % cap;
      decalCursor = (i + 1) % cap;
      dSurf[i] = surface;
      dPos[i].copy(point);
      dNormal[i].copy(normal);
      dScale[i] = dScaleTo[i] = size * (0.5 + 0.18 * k);
      dStrTo[i] = 0.58 + 0.42 * Math.min(speed / 4, 1);
      dShed[i] = 0;
      dSheds[i] = 0;
      placeDecal(i);
      decalInfo.setXYZW(i, rnd(), 0, 11 + rnd() * 3, dStrTo[i]);
      decalMore.setXY(i, Math.abs(normal.y) > 0.5 ? 0 : 1, 1);
      decalMore.needsUpdate = true;
    };

    // Trace three downward rays into the actual rounded block in its own
    // coordinate system. Roots can migrate around a corner as the body rolls.
    const drops = [
      { x: -.56, z: .24, phase: .69, period: 3.7, length: .32 },
      { x: .64, z: .18, phase: .13, period: 2.6, length: .21 },
      { x: .02, z: .59, phase: .41, period: 4.6, length: .26 },
    ];
    const inverseLinear = new THREE.Matrix3();
    const updateDrips = (dt: number, vel: THREE.Vector3, calm: boolean) => {
      const u = cubeUniforms;
      inverseLinear.setFromMatrix4(inv);
      const lag = u.uLag.value;
      const blend = 1 - Math.exp(-dt*7);
      lag.x += (THREE.MathUtils.clamp(-vel.x*.24,-.7,.7)-lag.x)*blend;
      lag.y += (THREE.MathUtils.clamp(-vel.z*.24,-.7,.7)-lag.y)*blend;
      const inner = size*.5-round;
      const free = 1 - THREE.MathUtils.smoothstep(vel.length(), .35, 2.3);
      for (let i=0; i<drops.length; i++) {
        const d = drops[i];
        v1.set(d.x, -1, d.z);
        v2.copy(v1).applyMatrix3(inverseLinear);
        let lo = 0, hi = size / v2.length();
        for (let k=0; k<10; ++k) {
          const l = (lo + hi)*.5;
          const x = Math.max(0, Math.abs(v2.x)*l-inner);
          const y = Math.max(0, Math.abs(v2.y)*l-inner);
          const z = Math.max(0, Math.abs(v2.z)*l-inner);
          if (x*x+y*y+z*z > round*round) hi=l;
          else lo=l;
        }
        v1.multiplyScalar(lo*u.uVol.value).add(u.uCenter.value);
        const root = u.uDrips.value[i];
        const old = d.phase;
        if (!calm) d.phase = (d.phase + dt*(1+impact*1.8)/d.period)%1;
        const grow = calm ? .54 : THREE.MathUtils.smoothstep(d.phase,0,.92);
        const recoil = THREE.MathUtils.smoothstep(d.phase,.92,1);
        const draw = size*d.length*(.25+.75*grow*(1-recoil))*(.32+.68*free);
        root.set(v1.x, v1.y, v1.z, draw);
        if (old < .92 && d.phase >= .92 && free > .85 && neckAmt < .12 && v1.y-draw > -half.y+.06) {
          v1.x += (v1.x-u.uCenter.value.x)*.08 + lag.x*draw/size;
          v1.z += (v1.z-u.uCenter.value.z)*.08 + lag.y*draw/size;
          v1.y -= draw;
          spawnFleck(v1, vel.x*.6, -.34, vel.z*.6, size*.042);
        }
      }
    };

    const onHit = (surface: number, point: THREE.Vector3, normal: THREE.Vector3, slide: THREE.Vector3, speed: number) => {
      impact = Math.max(impact, Math.min(1, speed / 2.5));
      if (speed > 0.45) deposit(surface, point, normal, speed);
      if (speed > 0.5) {
        burst(point, normal, slide, speed, Math.round(Math.min(10, 2 + speed * 2) * FLECK_SHARE[quality]));
      }
      if (speed > 2) {
        // What it left behind is missing from the cube for a few seconds.
        lost = Math.min(0.08, lost + 0.03 + 0.012 * (speed - 2));
        shake(Math.min(1, speed / 7) * 0.6);
      }
    };

    const landFleck = (o: number, nx: number, ny: number, nz: number) => {
      // Keep the flattened blob clear of the neighbouring surfaces.
      const m = fl[o + 9] * 2.7;
      if (ny === 0) fl[o + 1] = Math.min(half.y - m, Math.max(-half.y + m, fl[o + 1]));
      if (nx === 0) fl[o] = Math.min(half.x - m, Math.max(-half.x + m, fl[o]));
      if (nz === 0) fl[o + 2] = Math.max(-half.z + m, fl[o + 2]);
      fl[o + 6] = nx; fl[o + 7] = ny; fl[o + 8] = nz;
      fl[o + 10] = 0;
      fl[o + 12] = 2;
    };

    return {
      object: mesh,
      shadowRound: 0.75, // fixed: its sink changes with speed, and the shadow should not change shape with it
      color,
      shadow: 0.72,

      fixedUpdate({ body }) {
        // The faster it is going, the deeper it blobs into whatever it meets.
        sinkEnv = Math.max(Math.min(1, body.vel.length() / 3), sinkEnv * SINK_DECAY);
        feel.sink = Math.min(0.5, 0.2 + 0.3 * sinkEnv);
        // Against a wall, or held by one, it recovers its shape slowly; free, a little quicker.
        let held = body.attachment !== null;
        const list = body.contactList;
        for (let i = 0; i < 6; i++) if (list[i].touching && !list[i].front) held = true;
        // The glue creeps: a firm hold at first that gives way the longer it is pulled, so the
        // neck draws out slowly instead of springing back, then lets go.
        const att = body.attachment;
        feel.adhesion = att ? 0.045 + 0.255 * Math.exp(-att.stretchTime * 3.5) : 0.3;
        feel.jellyFreq = held ? 7 : 8.5;
        feel.jellyDamp = held ? 0.45 : 0.34;
      },

      update({ dt, time, body, eye, reducedMotion: calmNow, quality: q }) {
        quality = q;
        const u = cubeUniforms;
        u.uTime.value = time;
        u.uCalm.value = calmNow ? 0.25 : 1;
        u.uEye.value.copy(eye);
        u.uCenter.value.copy(body.pos);
        inv.copy(body.matrix).invert();
        u.uLocalEye.value.copy(eye).applyMatrix4(inv);
        u.uPen.value.copy(body.penetration);

        impact *= Math.exp(-dt * 4);
        u.uImpact.value = impact;
        lost *= Math.exp(-dt / 1.1);
        u.uVol.value = Math.cbrt(1 - lost);

        // ---- impacts: the body's own hits, then contacts that began too gently to count as
        // one (a dragged cube eased up to a wall). Never the open front. ----
        const list = body.contactList;
        for (let i = 0; i < 6; i++) cooldown[i] = Math.max(0, cooldown[i] - dt);
        for (const hit of body.hits) {
          const c = body.contacts[hit.surface];
          const si = c.axis * 2 + (c.side < 0 ? 1 : 0);
          if (c.front || cooldown[si] > 0) continue;
          cooldown[si] = 0.4;
          onHit(si, hit.point, hit.normal, hit.tangent, hit.speed);
        }
        for (let si = 0; si < 6; si++) {
          const c = list[si];
          if (c.front || !c.began || cooldown[si] > 0 || c.speed <= 0.45) continue;
          cooldown[si] = 0.4;
          onHit(si, c.point, c.normal, ZERO, c.speed);
        }

        // ---- the neck: the cube's own mesh, held to the wall by the body's adhesion ----
        const att = body.attachment;
        if (att) {
          // A thin elastic web can linger after it stops pulling the body.
          peelTime = calmNow ? 0 : .29;
          u.uNeckAnchor.value.copy(att.anchor);
          u.uNeckK.value = att.stretchRatio;
          neckAmt += (1 - neckAmt) * Math.min(1, dt * 30);
          neckVel = 0;
        } else if (peelTime > 0 && !calmNow && body.pos.distanceTo(u.uNeckAnchor.value)<size*1.85) {
          peelTime -= dt;
          u.uNeckK.value = Math.min(1,u.uNeckK.value + 2*dt);
        } else if (neckAmt !== 0 || neckVel !== 0) {
          peelTime = 0;
          // Let go: it snaps back into the body, overshooting once into a dimple.
          const w = calmNow ? 22 : 16;
          const z = calmNow ? 1 : 0.49;
          const n = Math.max(1, Math.ceil(dt / 0.004));
          const h = dt / n;
          for (let k = 0; k < n; k++) {
            neckVel += (-w * w * neckAmt - 2 * z * w * neckVel) * h;
            neckAmt += neckVel * h;
          }
          neckAmt = Math.max(-0.14, neckAmt);
          if (Math.abs(neckAmt) < 0.003 && Math.abs(neckVel) < 0.08) neckAmt = neckVel = 0;
        }
        u.uNeckAmt.value = neckAmt;
        updateDrips(dt, body.vel, calmNow);

        // A little gel stays at the adhesive foot when the sheet recoils.
        if (!calmNow) for (const c of list) {
          if (!c.released || c.front || c.stretch < size*.22) continue;
          cue?.('peel',c.anchor.x, Math.min(1,c.stretch/size+.24));
          v1.copy(c.anchor).addScaledVector(c.normal,.04);
          spawnFleck(v1,body.vel.x*.16,body.vel.y*.16,body.vel.z*.16,size*.052);
        }

        // ---- deposits age, swell toward their merged size, and shed the odd drop ----
        const info = decalInfo.array as Float32Array;
        const more = decalMore.array as Float32Array;
        const cap = DECAL_CAP[quality];
        let anyDecal = false;
        for (let i = 0; i < MAX_DECALS; i++) {
          const o = i * 4;
          if (info[o + 2] <= 0) continue;
          anyDecal = true;
          info[o + 1] += dt;
          // Over this tier's budget: start fading now.
          if (i >= cap && info[o + 1] < info[o + 2] * 0.7) info[o + 2] = Math.max(info[o + 1], 0.01) / 0.7;
          if (info[o + 1] >= info[o + 2]) {
            info[o + 2] = 0;
            continue;
          }
          const ease = Math.min(1, dt * 5);
          if (Math.abs(dStrTo[i] - info[o + 3]) > 1e-4) info[o + 3] += (dStrTo[i] - info[o + 3]) * ease;
          if (Math.abs(dScaleTo[i] - dScale[i]) > 1e-4) {
            dScale[i] += (dScaleTo[i] - dScale[i]) * ease;
            placeDecal(i);
          }
          if (dSheds[i] > 0 && more[i * 2] > 0.5) {
            dShed[i] -= dt;
            if (dShed[i] <= 0) {
              dSheds[i]--;
              dShed[i] = 2.2 + rnd() * 2.5;
              const str = info[o + 3];
              v1.copy(dPos[i]).addScaledVector(dNormal[i], 0.02);
              v1.y -= dScale[i] * str * 0.95;
              v1.x += dNormal[i].z * (rnd() - 0.5) * dScale[i] * str * 0.5;
              v1.z += dNormal[i].x * (rnd() - 0.5) * dScale[i] * str * 0.5;
              if (v1.y > -half.y + 0.05) spawnFleck(v1, 0, -0.1, 0, size * (0.03 + rnd() * 0.02));
            }
          }
        }
        if (anyDecal) decalInfo.needsUpdate = true;
        decals.visible = anyDecal;

        // ---- flecks ----
        let n = 0;
        for (let i = 0; i < MAX_FLECKS; i++) {
          const o = i * FS;
          const state = fl[o + 12];
          if (state === 0) continue;
          fl[o + 10] += dt;
          const r = fl[o + 9];
          if (state === 1) {
            fl[o + 4] -= GRAVITY * dt;
            fl[o] += fl[o + 3] * dt;
            fl[o + 1] += fl[o + 4] * dt;
            fl[o + 2] += fl[o + 5] * dt;
            // Past the open front there is nothing to land on: it is gone.
            if (fl[o + 10] > 6 || fl[o + 2] > half.z) {
              fl[o + 12] = 0;
              continue;
            }
            if (fl[o + 1] < -half.y) {
              fl[o + 1] = -half.y;
              if(!calmNow && fl[o+4]<-1.2) cue?.('drip',fl[o],Math.min(.44,-fl[o+4]*r*2));
              landFleck(o, 0, 1, 0);
            } else if (fl[o + 1] > half.y) {
              fl[o + 1] = half.y - r;
              fl[o + 4] = 0;
            } else if (Math.abs(fl[o]) > half.x) {
              const s = Math.sign(fl[o]);
              fl[o] = s * half.x;
              landFleck(o, -s, 0, 0);
            } else if (fl[o + 2] < -half.z) {
              fl[o + 2] = -half.z;
              landFleck(o, 0, 0, 1);
            }
          }
          if (fl[o + 12] === 1) {
            const sp = Math.hypot(fl[o + 3], fl[o + 4], fl[o + 5]);
            if (sp > 1e-3) quat.setFromUnitVectors(Z, v1.set(fl[o + 3] / sp, fl[o + 4] / sp, fl[o + 5] / sp));
            else quat.identity();
            const pop = Math.min(1, fl[o + 10] * 14);
            const st = 1 + Math.min(sp, 6) * 0.28;
            const thinR = (r * pop) / Math.sqrt(st);
            scl.set(thinR, thinR, r * pop * st);
            mat4.compose(v1.set(fl[o], fl[o + 1], fl[o + 2]), quat, scl);
          } else {
            const age = fl[o + 10];
            const k = age / fl[o + 11];
            if (k >= 1) {
              fl[o + 12] = 0;
              continue;
            }
            // A landed drop inside an existing deposit adds to its area. Do this
            // only while spreading so old drops cannot feed a new hit twice.
            if (age < 0.18) {
              v1.set(fl[o], fl[o + 1], fl[o + 2]);
              v2.set(fl[o + 6], fl[o + 7], fl[o + 8]);
              for (let j = 0; j < cap; j++) {
                const off = j * 4;
                if (info[off + 2] <= 0 || info[off + 1] >= info[off + 2] * 0.7 || dNormal[j].dot(v2) < 0.99) continue;
                const reach = dScale[j] * info[off + 3] * 0.72;
                if (dPos[j].distanceToSquared(v1) > reach * reach) continue;
                dScaleTo[j] = Math.min(size * 1.05, Math.hypot(dScaleTo[j], 1.8 * r));
                fl[o + 12] = 0;
                break;
              }
              if (fl[o + 12] === 0) continue;
            }
            const ny = fl[o + 7];
            const onWall = Math.abs(ny) < 0.5;
            if (onWall) {
              // Slide down the wall, slowing as it thins out.
              const slide = fl[o + 13] * Math.exp(-age * 0.9) * dt;
              fl[o + 1] = Math.max(-half.y + r * 2.7, fl[o + 1] - slide);
            }
            const shrink = 1 - THREE.MathUtils.smoothstep(k, 0.45, 1);
            const spread = 1 + 0.48 * (1 - Math.exp(-age * 16));
            v2.set(fl[o + 6], ny, fl[o + 8]);
            quat.setFromUnitVectors(Z, v2);
            const w = r * spread * shrink;
            scl.set(w, w * (onWall ? 1.7 : 1), r * 0.35 * shrink + 1e-5);
            v1.set(fl[o], fl[o + 1], fl[o + 2]).addScaledVector(v2, r * 0.08 * shrink + 0.002);
            mat4.compose(v1, quat, scl);
          }
          flecks.setMatrixAt(n++, mat4);
        }
        flecks.count = n;
        if (n > 0) flecks.instanceMatrix.needsUpdate = true;
      },

      /** The room changed shape: everything stuck to a surface moves with that surface. */
      resize(room) {
        const info = decalInfo.array as Float32Array;
        for (let i = 0; i < MAX_DECALS; i++) {
          if (info[i * 4 + 2] <= 0) continue;
          const axis = dSurf[i] >> 1;
          const side = dSurf[i] & 1 ? -1 : 1;
          const p = dPos[i];
          for (let a = 0; a < 3; a++) {
            const lim = room.getComponent(a);
            p.setComponent(a, a === axis ? side * lim : Math.min(lim, Math.max(-lim, p.getComponent(a))));
          }
          placeDecal(i);
        }
        for (let i = 0; i < MAX_FLECKS; i++) {
          const o = i * FS;
          if (fl[o + 12] !== 2) continue;
          const m = fl[o + 9] * 2.7;
          if (fl[o + 2] > room.z) {
            fl[o + 12] = 0;
            continue;
          }
          fl[o] = fl[o + 6] !== 0 ? -fl[o + 6] * room.x : Math.min(room.x - m, Math.max(-room.x + m, fl[o]));
          fl[o + 1] = fl[o + 7] !== 0 ? -fl[o + 7] * room.y : Math.min(room.y - m, Math.max(-room.y + m, fl[o + 1]));
          fl[o + 2] = fl[o + 8] !== 0 ? -fl[o + 8] * room.z : Math.max(-room.z + m, fl[o + 2]);
        }
        // The stored anchor belonged to the old wall.
        cooldown.fill(0);
        peelTime = neckAmt = neckVel = 0;
      },

      dispose() {
        scene.remove(flecks);
        scene.remove(decals);
        flecks.dispose();
        decals.dispose();
        geometry.dispose();
        material.dispose();
        fleckGeo.dispose();
        fleckMat.dispose();
        decalGeo.dispose();
        decalMat.dispose();
      },
    };
  },
} satisfies SkinDef;
