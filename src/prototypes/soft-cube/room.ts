/**
 * The room: five matte walls lit by one soft ceiling panel, shaded analytically.
 *
 * Static light (panel irradiance, corner darkening, floor bounce) only depends on
 * where a point is in the room, so it is computed once per resize() into a small
 * half-float atlas (one tile per surface) and looked up per pixel.
 *
 * There is no shadow map. Each pixel traces a handful of rays to points on the
 * panel and tests them against the cube's (deformed, rotated) box, which gives a
 * real penumbra: tight where the cube is close to a wall, wide where it is far.
 * Each ray's visibility is feathered by the spacing between rays, so a few rays
 * add up to a smooth gradient without per-pixel noise.
 * A closed-form box occlusion adds the contact darkening and the colour the cube
 * bleeds onto nearby walls, and the floor carries a faint blurred reflection.
 */
import * as THREE from 'three';

const vertexShader = /* glsl */ `
varying vec3 vWorld;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vN = -normal; // we are inside the box
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragmentShader = /* glsl */ `
// NS (shadow rays per axis) and USE_ATLAS come from material.defines.
#define NE 4 // irradiance samples per axis (analytic fallback only)
#define TILE float(ATLAS_TILE)

uniform vec3 uHalf;      // room half extents
uniform vec3 uLightC;    // panel centre (on the ceiling)
uniform vec2 uLightH;    // panel half size (x, z)
uniform vec3 uLightL;    // panel radiance
uniform float uFall;     // softens the inverse-square falloff
uniform vec3 uAlbedo;
uniform vec3 uAmbient;
uniform vec3 uBounce;    // light bounced off the lit floor
uniform mat4 uBoxInv;    // world -> cube space
uniform vec3 uBoxRad;    // cube half size
uniform float uBoxRound;  // 0 a sharp box .. 1 nearly a ball: how round the material's shadow is
uniform vec3 uBoxPos;    // cube centre
uniform float uBoxReach; // radius of a sphere that always contains it
uniform float uBoxOn;    // 0 while baking the environment map
uniform vec3 uCubeCol;
uniform vec3 uGlow;       // light the cube itself gives off
uniform float uSnow;
uniform float uShadowK;  // how opaque the cube's shadow is
uniform float uPost;     // vignette + grain (0 while baking)
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uStrikes[2]; // contact position and strength
uniform vec2 uAges;
uniform float uEnvironment;
uniform float uCaustic;  // light focused through the cube onto nearby surfaces (water)
#ifdef USE_ATLAS
uniform sampler2D uAtlas; // r: panel irradiance, g: corner darkening, b: floor bounce
#endif

varying vec3 vWorld;
varying vec3 vN;

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Slab test in cube space. Returns the entry distance along rd (negative if ro is
// inside), or a large negative number for a miss.
float boxHit(vec3 ro, vec3 rd, vec3 rad, out vec3 nor) {
  rd += (1.0 - step(1e-6, abs(rd))) * 1e-6;
  vec3 m = 1.0 / rd;
  vec3 n = m * ro;
  vec3 k = abs(m) * rad;
  vec3 t1 = -n - k;
  vec3 t2 = -n + k;
  float tN = max(max(t1.x, t1.y), t1.z);
  float tF = min(min(t2.x, t2.y), t2.z);
  nor = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
  return (tN > tF || tF < 0.0) ? -1e9 : tN;
}

// Closed-form ambient occlusion of a box (Inigo Quilez): the cosine-weighted
// solid angle of the box's silhouette hexagon as seen from the surface.
float boxOcclusion(vec3 p, vec3 n, vec3 rad) {
  vec3 f = rad * sign(p);
  vec3 s = sign(rad - abs(p));
  vec3 v0 = normalize(vec3(1.0, 1.0, -1.0) * f - p);
  vec3 v1 = normalize(vec3(1.0, s.x, s.x) * f - p);
  vec3 v2 = normalize(vec3(1.0, -1.0, 1.0) * f - p);
  vec3 v3 = normalize(vec3(s.z, s.z, 1.0) * f - p);
  vec3 v4 = normalize(vec3(-1.0, 1.0, 1.0) * f - p);
  vec3 v5 = normalize(vec3(s.y, 1.0, s.y) * f - p);
  #define EDGE(a, b) (dot(n, normalize(cross(a, b) + 1e-7)) * acos(clamp(dot(a, b), -1.0, 1.0)))
  return abs(EDGE(v0, v1) + EDGE(v1, v2) + EDGE(v2, v3) + EDGE(v3, v4) + EDGE(v4, v5) + EDGE(v5, v0)) / 6.2831853;
}

float panelWeight(vec3 L, vec3 N) {
  float d2 = max(dot(L, L), 1e-8);
  vec3 l = L * inversesqrt(d2);
  return max(dot(N, l), 0.0) * max(l.y, 0.0) / (d2 + uFall);
}

// How much of one panel ray gets past the cube: 0 through it, rising to 1 over
// "soft" (the gap between neighbouring rays where they pass the cube). The box is
// shrunk by half of that, so the feathered edge straddles the true silhouette.
float boxVis(vec3 ro, vec3 rd, vec3 rad, float spacing) {
  float tm = clamp(-dot(ro, rd) / max(dot(rd, rd), 1e-6), 0.0, 1.0);
  float soft = max(spacing * tm * 1.15, mix(0.006, 0.035, uBoxRound));
  if (uBoxRound > 0.01) {
    // A blob, not a box: find the ray's nearest pass to a rounded box by stepping between the
    // ray and the box's core (both convex, so this closes in on the true gap).
    float R = uBoxRound * min(rad.x, min(rad.y, rad.z));
    vec3 core = rad - R;
    float len2 = max(dot(rd, rd), 1e-6);
    float t = tm;
    vec3 q = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      vec3 p = ro + rd * t;
      q = max(abs(p) - core, 0.0);
      t = clamp(dot(p - sign(p) * q - ro, rd) / len2, 0.0, 1.0);
    }
    q = max(abs(ro + rd * t) - core, 0.0);
    return clamp((length(q) - R) / soft + 0.5, 0.0, 1.0);
  }
  vec3 r = max(rad - 0.5 * soft, rad * 0.35);
  rd += (1.0 - step(1e-6, abs(rd))) * 1e-6;
  vec3 m = 1.0 / rd;
  vec3 n = m * ro;
  vec3 k = abs(m) * r;
  vec3 t1 = -n - k;
  vec3 t2 = -n + k;
  float tN = max(max(t1.x, t1.y), t1.z);
  float tF = min(min(t2.x, t2.y), t2.z);
  if (tN <= tF && tF >= 0.0 && tN <= 1.0) return 0.0;
  // A miss: the ray leaves one slab (tF) before it enters another (tN). The nearer
  // of those two points is within a factor of sqrt(2) of the true gap.
  vec3 a = abs(ro + rd * clamp(tN, 0.0, 1.0)) - r;
  vec3 b = abs(ro + rd * clamp(tF, 0.0, 1.0)) - r;
  float d = min(length(max(a, 0.0)), length(max(b, 0.0)));
  return clamp(d / soft, 0.0, 1.0);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec3 P = vWorld;
  vec3 N = normalize(vN);

  // Warp the lighting, panel and moving shadow together under the surge.
  float surge=0., sprayShadow=0.;
  if (uEnvironment==4. && uPost>.5) {
    for(int i=0;i<2;i++){
      float t=uAges[i];
      if(t>1.25) continue;
      vec3 d=vWorld-uStrikes[i].xyz;
      float r=length(d);
      float force=uStrikes[i].w*smoothstep(0.,.10,t)*(1.-smoothstep(.12,1.25,t));
      // The spray briefly scatters the panel light away from the wall.
      // Keep the luminous edges legible even against the bright back wall.
      sprayShadow=max(sprayShadow,force*(1.-smoothstep(.52,2.5,r))*(1.-smoothstep(.28,.83,t)));
      force*=1.-smoothstep(.25,1.45,r);
      float a=force*(1.7+.25*sin(15.*r-13.*t));
      vec3 q=d-N*dot(N,d);
      vec3 curled=q*cos(a)+cross(N,q)*sin(a);
      // Fade the displacement at shared edges. Use room coordinates
      // for the moving caustic so neighbouring faces agree at each seam.
      vec3 margin=uHalf-abs(vWorld)+abs(N);
      P+=(curled-q)*smoothstep(.0,.32,min(margin.x,min(margin.y,margin.z)));
      float flow=dot(d,vec3(3.,4.,5.))*cos(a)+dot(d,vec3(5.,-3.,2.))*sin(a);
      float eddy=dot(d,vec3(-6.,3.,5.))*cos(a)+dot(d,vec3(2.,5.,-3.))*sin(a);
      float caustic=sin(flow*1.7+sin(eddy*2.-5.*t)+r*11.-9.*t);
      caustic+=sin(eddy*2.6+cos(flow*1.7+r*8.)-6.*t);
      surge+=force*pow(.5+.25*caustic,4.);
    }
    P=clamp(P,-uHalf,uHalf);
  }

  // ---- the panel: smooth irradiance from fixed samples, shadow from jittered ones ----
  vec3 pB = (uBoxInv * vec4(P, 1.0)).xyz;
  vec3 nB = normalize((uBoxInv * vec4(N, 0.0)).xyz);
  vec3 cB = (uBoxInv * vec4(uLightC, 1.0)).xyz;
  vec3 axB = (uBoxInv * vec4(uLightH.x, 0.0, 0.0, 0.0)).xyz;
  vec3 azB = (uBoxInv * vec4(0.0, 0.0, uLightH.y, 0.0)).xyz;
  vec2 jit = vec2(ign(gl_FragCoord.xy), ign(gl_FragCoord.xy * vec2(-1.0, 1.0) + vec2(4096.37, 71.37)));
  vec3 rad = uBoxRad * mix(.95,.78,uSnow); // the cube's corners are round, so its shadow is a touch smaller
  // Soft materials sink into the walls, but this box does not deform: where it pokes through a
  // wall its cross-section would print as a hard-edged square beside the squashed material.
  // Shade each wall as if it stood at the box's deepest point, so the box only ever touches it.
  {
    vec3 nP = normalize(transpose(inverse(mat3(uBoxInv))) * N); // the wall's true normal in cube space
    float toWall = dot(nP, pB);
    float poke = dot(abs(nP), uBoxRad * 0.99) - abs(toWall);
    // A little further still: the squashed material is rounder than the box, and a box held just
    // off the wall casts a soft-edged shadow where one standing on it prints its square footprint.
    if (poke > 0.0) {
      poke += min(2.0 * poke, 0.06);
      pB += nP * (toWall < 0.0 ? -poke : poke);
    }
  }
  vec3 hn;

  // ---- static light: panel irradiance, soft corners, one bounce off the floor ----
#ifdef USE_ATLAS
  vec3 qr = P / uHalf;
  vec2 st;
  float tile;
  if (abs(N.y) > 0.5) { st = qr.xz; tile = N.y > 0.0 ? 0.0 : 1.0; }
  else if (abs(N.x) > 0.5) { st = qr.zy; tile = N.x > 0.0 ? 2.0 : 3.0; }
  else { st = qr.xy; tile = N.z > 0.0 ? 4.0 : 5.0; }
  st = clamp(st * 0.5 + 0.5, 0.0, 1.0);
  vec2 cell = vec2(mod(tile, 3.0), floor(tile / 3.0));
  // Texel centres sit exactly on the tile's edges, so bilinear never crosses tiles.
  vec3 lit = texture2D(uAtlas, (cell * TILE + 0.5 + st * (TILE - 1.0)) / (vec2(3.0, 2.0) * TILE)).rgb;
  float E = lit.r;
  float corner = lit.g;
  float bounce = lit.b;
#else
  float E = 0.0;
  for (int i = 0; i < NE; i++) {
    for (int j = 0; j < NE; j++) {
      vec2 c = (vec2(float(i), float(j)) + 0.5) / float(NE) * 2.0 - 1.0;
      E += panelWeight(uLightC + vec3(c.x * uLightH.x, 0.0, c.y * uLightH.y) - P, N);
    }
  }
  E *= 4.0 * uLightH.x * uLightH.y / float(NE * NE);
  vec3 dw = uHalf - abs(P);
  dw.z = P.z + uHalf.z; // the front of the room is open
  vec3 aw = mix(1.0 - 0.3 * exp(-dw / 0.5), vec3(1.0), abs(N));
  float corner = aw.x * aw.y * aw.z;
  vec3 Lb = vec3(0.0, -uHalf.y, 0.0) - P;
  float db = dot(Lb, Lb);
  vec3 lb = Lb * inversesqrt(db + 1e-4);
  float bounce = max(dot(N, lb), 0.0) * max(-lb.y, 0.0) / (db + uFall);
#endif

  // Most of the room can't be in the cube's shadow: skip the rays unless the cone
  // from this point up to the panel passes near the cube.
  float shadow = 1.0;
  vec3 toL = uLightC - P;
  vec3 toC = uBoxPos - P;
  float tcRaw = dot(toC, toL) / max(dot(toL, toL), 1e-6);
  float tc = clamp(tcRaw, 0.0, 1.0);
  float miss = length(toC - toL * tc) - (uBoxReach + length(uLightH) * tc);
  if (uBoxOn > 0.5 && miss < 0.0) {
    float wSum = 0.0;
    float vSum = 0.0;
    // Feathered rays already sum to a smooth ramp; a quarter-cell dither only
    // breaks up what little ripple is left.
    vec2 off = 0.5 + (jit - 0.5) * 0.25;
    float spacing = 2.0 * max(length(axB), length(azB)) / float(NS);
    for (int i = 0; i < NS; i++) {
      for (int j = 0; j < NS; j++) {
        vec2 cj = (vec2(float(i), float(j)) + off) / float(NS) * 2.0 - 1.0;
        float w = panelWeight(uLightC + vec3(cj.x * uLightH.x, 0.0, cj.y * uLightH.y) - P, N);
        wSum += w;
        vSum += w * boxVis(pB, cB + cj.x * axB + cj.y * azB - pB, rad, spacing);
      }
    }
    shadow = mix(1.0, vSum / max(wSum, 1e-6), uShadowK);
  }

  // ---- the cube: contact occlusion and colour bleed ----
  // The cube is rounded: only the rounded volume counts as covered, and the sliver between it
  // and the sharp corner fades out instead of printing a hard chip beside the silhouette.
  float edge = max(max(abs(pB.x) - rad.x, abs(pB.y) - rad.y), abs(pB.z) - rad.z);
  float rr = (0.4 + 0.45 * uBoxRound) * min(rad.x, min(rad.y, rad.z));
  float dRound = length(max(abs(pB) - (rad - rr), 0.0)) - rr;
  float occIn = 1.0 - 0.55 * smoothstep(0.0, 0.35 * rr, dRound);
  // Bridge the sharp box boundary, where the solid angle is singular.
  float coverage = occIn;
  if (edge > 0.001) {
    coverage = mix(occIn, clamp(boxOcclusion(pB, nB, rad), 0.0, 1.0), smoothstep(0.001, rr, edge));
  }
  // A crumbling silhouette can retreat well inside the old box. Blend to
  // diffuse contact shading instead of projecting intact corners into holes.
  if (uSnow > .5 && uBoxOn > .5) {
    float falloff = smoothstep(.28,.86,length(pB));
    coverage = mix(.72,coverage*.48,falloff);
    shadow = mix(.44,shadow,falloff);
  }
  float occ = uBoxOn * uShadowK * coverage;
  vec3 fill = (uAmbient + uBounce * bounce) * corner;
  vec3 toCube = uBoxPos - P;
  float dc = dot(toCube, toCube);
  // The cube's own light: a hot core on whatever is close, gone by the far walls.
  float gq = dc / 0.81;
  vec3 glow = uBoxOn * uGlow * max(dot(N, toCube * inversesqrt(dc + 1e-4)), 0.0) * 0.887 / ((dc + 0.05) * (1.0 + gq * gq));
  // A touch cooler at the back, warmer underfoot: reads as depth, still a white room.
  vec3 albedo = uAlbedo * (N.z > 0.5 ? vec3(0.980, 0.995, 1.016) : (N.y > 0.5 ? vec3(1.016, 1.0, 0.976) : vec3(1.0)));
  vec3 direct = uLightL * E;
  // Right under/against the cube the direct light is pinched off too (contact shadow).
  vec3 irr = direct * shadow * (1.0 - 0.45 * occ * occ) + fill * (1.0 - occ * 0.9) + glow;
  vec3 col = albedo * irr + albedo * uCubeCol * occ * (fill * 0.9 + direct * 0.35);

  // ---- caustics: light gathered by the cube, thrown along the panel's rays ----
  if (uBoxOn > 0.5 && uCaustic > 0.001 && tcRaw > 0.0) {
    vec3 perp = toC - toL * tcRaw; // from this point's light ray to the cube's centre
    // At mid-height the ray separation is only half the floor distance.
    // Bound the footprint in receiver space so it follows lateral throws.
    float R = length(uBoxRad) * (0.78 + 0.32 * tc);
    vec3 lateral = toC - N * dot(toC, N);
    float m = 1.0 - smoothstep(0.2 * R, R, length(perp));
    m *= 1.0 - smoothstep(0.30 * R, 1.15 * R, length(lateral));
    m *= smoothstep(0.0, 0.1, tcRaw) * (1.0 - smoothstep(0.85, 1.0, tcRaw));
    m *= min(1.0, 2.5 * max(dot(N, toL * inversesqrt(dot(toL, toL) + 1e-6)), 0.0)) / (1.0 + 0.1 * dc);
    if (m > 0.002) {
      vec2 cp = (perp.xz + perp.y * vec2(0.53, 0.71)) * 8.0;
      float na = vnoise(cp + vec2(uTime * 0.33, uTime * 0.19));
      float nb = vnoise(cp * 1.37 + vec2(-uTime * 0.26, uTime * 0.29) + na * 0.7 + 7.3);
      float ridge = clamp(1.0 - abs(na - nb) * 8.0, 0.0, 1.0);
      ridge *= ridge;
      float cmax = max(max(uCubeCol.r, uCubeCol.g), max(uCubeCol.b, 1e-3));
      vec3 ctint = mix(vec3(1.0), uCubeCol / cmax, 0.3);
      col += albedo * direct * ctint * (uCaustic * m * (ridge * 0.3 - 0.03));
    }
  }

  // ---- floor: a faint, blurred reflection of the cube ----
  if (uBoxOn > 0.5 && N.y > 0.5) {
    vec3 V = normalize(P - cameraPosition);
    vec3 R = reflect(V, N);
    vec3 roff = vec3(jit.x - 0.5, 0.0, jit.y - 0.5) * 0.12;
    vec3 rdB = (uBoxInv * vec4(R + roff, 0.0)).xyz;
    float t = boxHit(pB, rdB, uBoxRad * mix(.97,.69,uSnow), hn);
    if (t > 0.0) {
      float fres = 0.035 + 0.4 * pow(clamp(1.0 - dot(-V, N), 0.0, 1.0), 3.0);
      float shade = 0.55 + 0.45 * hn.y;
      col = mix(col, uCubeCol * shade * (uAmbient * 2.2 + 0.25) + uGlow * 0.12, fres * exp(-t * 0.9));
    }
  }

  // ---- the panel itself, with a soft halo on the ceiling ----
  if (N.y < -0.5) {
    float r = 0.06;
    vec2 q = abs(P.xz - uLightC.xz) - (uLightH - r);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    float aa = max(fwidth(sd), 1e-4);
    col += uLightL * 0.024 * exp(-max(sd, 0.0) / 0.075);
    // The environment bake sees the panel at its true radiance. On screen that just
    // clips to a white slab, so show a diffuser instead: bright, but with a shape.
    vec3 lamp = uLightL / max(uLightL.x, 1e-6);
    float face = 1.0 - smoothstep(-0.5, 0.0, sd);
    vec3 shown = mix(uLightL * 1.6, lamp * (1.2 + 0.5 * face), uPost);
    col = mix(col, shown, 1.0 - smoothstep(-aa, aa, sd));
  }

  // Dispersion fans from the strike across the two adjoining surfaces.
  // Use world distances for continuity as a beam folds over a room corner.
  if(uEnvironment==5. && uPost>.5 && uAges.x<1.38) {
    vec3 q=P-uStrikes[0].xyz;
    float r=length(q), t=uAges.x;
    float energy=uStrikes[0].w*exp(-1.9*t-.45*r)*smoothstep(0.,.07,t-r*.075);
    for(int j=0;j<3;j++){
      float a=.28+float(j)*1.01+.18*exp(-4.*t);
      float lane=dot(q,vec3(cos(a),sin(a),cos(2.*a)))/(.19+r);
      vec3 spectral=abs(vec3(-.064,0.,.064)+lane);
      col+=energy*2.3*exp(-spectral*spectral*670.);
    }
  }

  // Roll the light change around the room according to distance from the
  // contact. In Galaxy the shell opens onto a distant sky, viewed through
  // the moving camera, while the fracture edges stay fixed in room space.
  col*=1.-vec3(.34,.30,.27)*sprayShadow;
  col+=vec3(.42,.5,.55)*surge;
  if (uEnvironment < 3.5 && uPost > .5 && min(uAges.x,uAges.y)<2.65) {
    float dusk=0., light=0., lip=0., breach=0., wash=0.;
    for (int i=0;i<2;i++) {
      float age=uAges[i];
      if(age>=2.65) continue;
      float d=length(P-uStrikes[i].xyz);
      float power=uStrikes[i].w;
      if (uEnvironment < 1.5) {
        // The outer ring of the flying pieces is the same regular dodecagon
        // as this opening. Both use the wall's local XY and the same scale.
        vec3 delta=P-uStrikes[i].xyz;
        if(abs(dot(N,delta))<.001 && d<.71) {
          vec2 q=abs(N.x)>.5 ? vec2(-N.x*delta.z,delta.y) :
            abs(N.y)>.5 ? vec2(delta.x,-N.y*delta.z) : delta.xy;
          float sector=3.14159265/6.;
          float angle=mod(atan(q.y,q.x+.00001)-1.26*sector,sector)-.5*sector;
          float rad=d*cos(angle)/power;
          float travel=age-.28*d/power;
          float aperture=(1.-smoothstep(.59,.61,rad))*smoothstep(0.,.065,travel)
            *(1.-smoothstep(1.37,1.63,travel));
          breach=max(breach,aperture);
          lip=max(lip,aperture*exp(-abs(rad-.59)*54.));
        }
        // The shock travels out and then recedes toward the hole.
        float delay=age-.225*d;
        float openK=smoothstep(-.09,.13,delay)*(1.-smoothstep(1.1,2.58,age+.19*d));
        dusk=max(dusk,openK*min(1.,power));
      } else {
        float delay=age-.095*d;
        float pulse=power*smoothstep(-.05,.1,delay)*(1.-smoothstep(.25,1.18,delay));
        light=max(light,pulse*(.36+.64/(1.+d*d)));
        wash+=pulse*(.61/(.38+4.*d*d)+.095/(.19+dc));
      }
    }
    if (uEnvironment < 1.5) {
      vec2 sky=normalize(P-cameraPosition).xy*105.;
      vec2 id=floor(sky);
      vec2 pt=fract(sky)-.15-.7*vec2(hash12(id+7.),hash12(id+14.));
      float fog=vnoise(sky*.062+uTime*.08);
      vec3 beyond=vec3(.003,.004,.023)+vec3(.052,.016,.145)*fog*fog*fog;
      beyond+=smoothstep(.88,1.,hash12(id))*vec3(1.6,1.25,2.)*exp(-dot(pt,pt)*85.);
      // Darken before opening; avoid grey shards hanging over a bright sky
      // during recovery. The triangular cracks require no neighbour search.
      vec2 tile=(P.xy+P.z*vec2(.72,.87))*1.48;
      tile+=.045*sin(tile.yx*4.7);
      vec3 lattice=abs(fract(vec3(tile,tile.x+tile.y))-.5);
      float edge=.5-max(max(lattice.x,lattice.y),lattice.z);
      float gap=edge-.52*dusk*dusk;
      float reveal=(1.-smoothstep(-.022,.022,gap))*smoothstep(.23,.76,dusk);
      col*=mix(vec3(1.),vec3(.009,.004,.026),smoothstep(.0,.62,dusk));
      col=mix(col,beyond,max(reveal,breach));
      col+=vec3(.54,.12,1.2)*(.65*lip+dusk*exp(-abs(gap)*47.)*.29);
    } else {
      vec3 hue=uEnvironment<2.5 ? vec3(.49,.08,1.) : mix(vec3(.01,.91,.66),vec3(.49,.1,.91),.5+.5*sin(P.y*5.+P.z*3.-uTime*6.));
      col*=mix(vec3(1.),vec3(.046,.025,.092),sqrt(light));
      col+=hue*wash;
    }
  }

  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 vc = uv - 0.5;
  col *= 1.0 - uPost * 0.3 * dot(vc, vc);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // A still, triangular dither hides banding in the long soft gradients.
  gl_FragColor.rgb += uPost * (hash12(gl_FragCoord.xy) + hash12(gl_FragCoord.yx + 37.73) - 1.0) * 0.010;
}
`;

const ATLAS_TILE = 64; // texels per room surface
const ATLAS_W = ATLAS_TILE * 3;
const ATLAS_H = ATLAS_TILE * 2;
const SHADOW_RAYS = [3, 4, 6] as const; // per axis, by quality level

export interface Room {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  /** Fit the room to new half extents and relight it. */
  resize(half: THREE.Vector3): void;
  /** Optional: lets the room check what the renderer supports. The static-light atlas is built on the CPU, so this is never required. */
  prepare(renderer: THREE.WebGLRenderer): void;
  /** Shadow rays per pixel: 0 = 9, 1 = 16, 2 = 36 (default). Recompiles the shader. */
  setQuality(level: 0 | 1 | 2): void;
  dispose(): void;
}

export function createRoom(cubeColor: THREE.Color, cubeHalf: number): Room {
  // Static light per surface. Half floats filter linearly in WebGL2 without extensions.
  const atlasData = new Uint16Array(ATLAS_W * ATLAS_H * 4);
  const atlas = new THREE.DataTexture(atlasData, ATLAS_W, ATLAS_H, THREE.RGBAFormat, THREE.HalfFloatType);
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearFilter;
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
  atlas.generateMipmaps = false;
  atlas.colorSpace = THREE.NoColorSpace;

  const uniforms: Record<string, THREE.IUniform> = {
    uHalf: { value: new THREE.Vector3(1, 1, 1) },
    uLightC: { value: new THREE.Vector3() },
    uLightH: { value: new THREE.Vector2(0.6, 0.55) },
    uLightL: { value: new THREE.Vector3() },
    uFall: { value: 0.4 },
    uAlbedo: { value: new THREE.Color(0.86, 0.845, 0.82) },
    uAmbient: { value: new THREE.Vector3(0.4, 0.412, 0.435) },
    uBounce: { value: new THREE.Vector3() },
    uBoxInv: { value: new THREE.Matrix4() },
    uBoxRad: { value: new THREE.Vector3(cubeHalf, cubeHalf, cubeHalf) },
    uBoxRound: { value: 0 },
    uBoxPos: { value: new THREE.Vector3() },
    uBoxReach: { value: cubeHalf * 1.732 * 1.45 },
    uBoxOn: { value: 1 },
    uCubeCol: { value: cubeColor },
    uGlow: { value: new THREE.Vector3() },
    uSnow: { value: 0 },
    uShadowK: { value: 1 },
    uPost: { value: 1 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uStrikes: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uAges: { value: new THREE.Vector2(10, 10) },
    uEnvironment: { value: 0 },
    uCaustic: { value: 0 },
    uAtlas: { value: atlas },
  };
  const geometry = new THREE.BoxGeometry(2, 2, 2);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    defines: { NS: SHADOW_RAYS[2], ATLAS_TILE, USE_ATLAS: '' },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  // The same maths as the shader's analytic path, once per texel instead of per pixel.
  const bakeAtlas = (half: THREE.Vector3, hx: number, hz: number, fall: number) => {
    const T = ATLAS_TILE;
    const toHalf = THREE.DataUtils.toHalfFloat;
    const one = toHalf(1);
    const NE = 4;
    const area = (4 * hx * hz) / (NE * NE);
    for (let tile = 0; tile < 6; tile++) {
      const ox = (tile % 3) * T;
      const oy = Math.floor(tile / 3) * T;
      const axis = tile >> 1; // 0: floor/ceiling (y), 1: left/right (x), 2: back/front (z)
      const sign = tile % 2 === 0 ? 1 : -1; // inward normal along that axis
      const nx = axis === 1 ? sign : 0;
      const ny = axis === 0 ? sign : 0;
      const nz = axis === 2 ? sign : 0;
      for (let j = 0; j < T; j++) {
        const v = (j / (T - 1)) * 2 - 1;
        for (let i = 0; i < T; i++) {
          const u = (i / (T - 1)) * 2 - 1;
          let px: number, py: number, pz: number;
          if (axis === 0) { px = u * half.x; py = -sign * half.y; pz = v * half.z; }
          else if (axis === 1) { px = -sign * half.x; py = v * half.y; pz = u * half.z; }
          else { px = u * half.x; py = v * half.y; pz = -sign * half.z; }

          // Panel irradiance.
          let E = 0;
          for (let a = 0; a < NE; a++) {
            const lx = (((a + 0.5) / NE) * 2 - 1) * hx - px;
            for (let b = 0; b < NE; b++) {
              const lz = (((b + 0.5) / NE) * 2 - 1) * hz - pz;
              const ly = half.y - py;
              const d2 = Math.max(lx * lx + ly * ly + lz * lz, 1e-8);
              const inv = 1 / Math.sqrt(d2);
              E += (Math.max((nx * lx + ny * ly + nz * lz) * inv, 0) * Math.max(ly * inv, 0)) / (d2 + fall);
            }
          }
          E *= area;

          // Soft corners: walls shade each other where they meet (the front is open).
          const cx = axis === 1 ? 1 : 1 - 0.3 * Math.exp(-(half.x - Math.abs(px)) / 0.5);
          const cy = axis === 0 ? 1 : 1 - 0.3 * Math.exp(-(half.y - Math.abs(py)) / 0.5);
          const cz = axis === 2 ? 1 : 1 - 0.3 * Math.exp(-(pz + half.z) / 0.5);

          // One bounce off the pool of light on the floor.
          const bx = -px;
          const by = -half.y - py;
          const bz = -pz;
          const db = bx * bx + by * by + bz * bz;
          const binv = 1 / Math.sqrt(db + 1e-4);
          const bounce = (Math.max((nx * bx + ny * by + nz * bz) * binv, 0) * Math.max(-by * binv, 0)) / (db + fall);

          const o = ((oy + j) * ATLAS_W + ox + i) * 4;
          atlasData[o] = toHalf(E);
          atlasData[o + 1] = toHalf(cx * cy * cz);
          atlasData[o + 2] = toHalf(bounce);
          atlasData[o + 3] = one;
        }
      }
    }
    atlas.needsUpdate = true;
  };

  let quality: 0 | 1 | 2 = 2;

  return {
    mesh,
    uniforms,
    resize(half) {
      mesh.scale.copy(half);
      (uniforms.uHalf.value as THREE.Vector3).copy(half);
      (uniforms.uLightC.value as THREE.Vector3).set(0, half.y, 0);
      const hx = Math.min(0.95, Math.max(0.58, half.x * 0.5));
      const hz = 0.56;
      (uniforms.uLightH.value as THREE.Vector2).set(hx, hz);
      // A tall room would be dim at the bottom with a true inverse-square falloff,
      // so soften it with the room's height and aim for the same floor brightness.
      const height = half.y * 2;
      const fall = 0.3 * height * height;
      uniforms.uFall.value = fall;
      const floorE = (4 * hx * hz) / (height * height + fall);
      const L = 1.08 / floorE;
      (uniforms.uLightL.value as THREE.Vector3).set(L, L * 0.965, L * 0.91);
      const b = 0.5 * (height * height * 0.25 + fall);
      (uniforms.uBounce.value as THREE.Vector3).set(b, b * 0.95, b * 0.88);
      bakeAtlas(half, hx, hz, fall);
    },
    prepare(renderer) {
      // Sampling a filtered half-float texture is core WebGL2; anything older shades analytically.
      if (!renderer.capabilities.isWebGL2 && material.defines.USE_ATLAS !== undefined) {
        delete material.defines.USE_ATLAS;
        material.needsUpdate = true;
      }
    },
    setQuality(level) {
      if (level === quality) return;
      quality = level;
      material.defines.NS = SHADOW_RAYS[level];
      material.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      atlas.dispose();
    },
  };
}
