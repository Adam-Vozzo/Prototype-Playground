// A net bag of glass marbles.
//
// The bag has no shape of its own: its silhouette is whatever the marbles inside are doing
// (marbleSim.ts). The net is shrink-wrapped over the pile every frame and gathered to a neck
// that trails away from the weight. A hard slam bursts the drawstring and the marbles go
// everywhere; then they roll home and hop back in through the mouth, one clack at a time.
//
// The glass is shaded analytically: each marble refracts and reflects a parallax-correct model
// of the white room and its ceiling panel, and its vanes, ribbons and bubbles are marched in the
// marble's own turning frame, so you can watch them roll.
import * as THREE from 'three';
import {
  AGATE, BAG, BOUNCE, CATCH, CATSEYE, CINCHED, CLACK, CLEARIE, marbleSim, OXBLOOD, ROPE_NODES, ROPES,
  STEELIE, SWIRL,
} from './marbleSim';
import type { Skin, SkinDef } from './types';

const COUNT = [30, 36, 42];
const BURST_AT = 2.7; // speed into a wall that the drawstring cannot take
const U = 32; // net columns
const FRILL = 3, TENT = 5, HULL = 12;
const ROWS = FRILL + 1 + TENT + HULL;
const PHI0 = 0.96; // polar angle (from the neck) where the net leaves the pile for the neck
const PAD = 0.034;
const ROPE_SUB = 3;
const ROPE_RINGS = (ROPE_NODES - 1) * ROPE_SUB + 1;
const ROPE_SIDES = 5;
const GLINTS = 28;

const noise = /* glsl */ `
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+1.), f.x), f.y), f.z);
  }
`;

const marbleVertex = /* glsl */ `
  attribute vec4 iPos;   // centre, radius
  attribute vec4 iQuat;
  attribute vec3 iLook;  // seed, kind, in the bag
  attribute vec3 iA;
  attribute vec3 iB;
  attribute vec3 iT;
  varying vec3 vW;
  varying vec3 vC;
  varying float vR;
  varying vec4 vQ;
  varying vec3 vLook;
  varying vec3 vA;
  varying vec3 vB;
  varying vec3 vT;
  void main(){
    vec3 w = iPos.xyz + position * iPos.w;
    vW = w; vC = iPos.xyz; vR = iPos.w; vQ = iQuat; vLook = iLook; vA = iA; vB = iB; vT = iT;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  }
`;

const marbleFragment = /* glsl */ `
  uniform vec3 uHalf;
  uniform vec4 uPile; // middle of the pile in the bag, and its radius
  varying vec3 vW;
  varying vec3 vC;
  varying float vR;
  varying vec4 vQ;
  varying vec3 vLook;
  varying vec3 vA;
  varying vec3 vB;
  varying vec3 vT;
  ${noise}
  // World direction -> the marble's own frame.
  vec3 toLocal(vec3 v){ vec3 u = -vQ.xyz; return v + 2. * cross(u, cross(u, v) + vQ.w * v); }

  // How much of a ray's first stretch runs through the pile of other marbles.
  float buried(vec3 P, vec3 d){
    vec3 oc = uPile.xyz - P;
    float b = dot(oc, d), disc = uPile.w * uPile.w - (dot(oc, oc) - b * b);
    if (disc <= 0.) return 0.;
    float s = sqrt(disc);
    return max(b + s - max(b - s, 0.), 0.) / uPile.w;
  }

  // The room as the marble sees it: white walls, one bright panel overhead, the dark of the
  // viewer's side through the open front, and its neighbours in the bag.
  vec3 env(vec3 P, vec3 d){
    d += vec3(1e-4, 1e-4, -1e-4);
    vec3 t3 = (sign(d) * uHalf - P) / d;
    float t = min(t3.x, min(t3.y, t3.z));
    vec3 H = P + d * t;
    vec3 col;
    if (t3.y <= t3.x && t3.y <= t3.z) {
      if (d.y > 0.) {
        vec2 q = abs(H.xz) - vec2(.6, .55);
        col = mix(vec3(.8, .79, .77), vec3(9.), 1. - smoothstep(-.03, .03, max(q.x, q.y)));
      } else {
        col = vec3(.5, .49, .47) + .3 * exp(-dot(H.xz, H.xz) * .9);
        // Its own shadow, where it sits on the floor.
        vec2 o = H.xz - vC.xz;
        float near = exp(-max(vC.y - vR + uHalf.y, 0.) * 16.);
        col *= 1. - .72 * near * exp(-dot(o, o) / (vR * vR * 1.5));
      }
    } else if (t3.z <= t3.x && d.z > 0.) {
      col = vec3(.06, .065, .075) + .13 * smoothstep(-1., 1., H.y / uHalf.y);
    } else {
      col = mix(vec3(.5, .49, .47), vec3(.88, .87, .85), smoothstep(-1., 1., H.y / uHalf.y));
    }
    if (vLook.z > .01) {
      float k = smoothstep(.45, 1.5, buried(P, d)) * vLook.z;
      float nz = n3(d * 2.4 + vLook.x * 7.);
      vec3 glass = .5 + .5 * cos(6.2832 * (nz * 1.7 + vLook.x + vec3(0., .33, .67)));
      glass = mix(vec3(dot(glass, vec3(.333))), glass, .7) * (.16 + .4 * nz);
      col = mix(col, glass, k * .8);
    }
    return col;
  }

  // Cat's-eye: three or four curved blades of colour let into clear glass.
  vec4 cats(vec3 p, float seed){
    float blades = fract(seed * 13.) > .55 ? 4. : 3.;
    float rho = length(p.xz);
    float ang = atan(p.z, p.x) + p.y * (.9 + fract(seed * 7.) * 1.5);
    float lens = .66 * sqrt(max(1. - p.y * p.y * 1.45, 0.));
    float f = abs(fract(ang * blades / 6.2832) - .5) * 6.2832 / blades * rho;
    float th = .06 + .08 * rho;
    float m = smoothstep(th, th * .45, f) * smoothstep(lens, lens - .09, rho);
    return vec4(mix(vA, vB, smoothstep(.18, .5, rho)), m * .92);
  }
  // Swirl: ribbons wound round a shell just under the surface, over a twisted candy core.
  // Both are spheres, so the ray meets them exactly: no marching, no grain.
  float twistOf(float seed){ return 1.6 + fract(seed * 5.) * 2.; }
  vec4 ribbon(vec3 p, float seed){
    float ang = atan(p.z, p.x) + p.y * twistOf(seed);
    float strands = 3. + floor(fract(seed * 11.) * 3.);
    float a = ang * strands / 6.2832;
    float w = fwidth(a) * 1.5 + .03;
    float m = smoothstep(.2 + w, .2 - w, abs(fract(a) - .5)) * smoothstep(.76, .6, abs(p.y));
    return vec4(mod(floor(a), 2.) < .5 ? vA : vB, m * .96);
  }
  vec3 candy(vec3 p, float seed){
    float a = (atan(p.z, p.x) + p.y * twistOf(seed) * 3.2) * 4. / 6.2832;
    float w = fwidth(a) * 1.5 + .04;
    return mix(vec3(.95, .94, .9), vB, smoothstep(.22 + w, .22 - w, abs(fract(a) - .5)) * .9);
  }
  void layer(inout vec4 acc, vec4 s, float lit){
    acc.rgb += (1. - acc.a) * s.a * s.rgb * lit;
    acc.a += (1. - acc.a) * s.a;
  }

  void main(){
    vec3 N = normalize(vW - vC);
    vec3 V = normalize(cameraPosition - vW);
    float NV = clamp(dot(N, V), 0., 1.);
    float F = .04 + .96 * pow(1. - NV, 5.);
    vec3 refl = env(vW, reflect(-V, N));
    float kind = vLook.y, seed = vLook.x;
    vec3 pl = toLocal(N);
    vec3 col;
    if (kind > 3.5 && kind < 4.5) {
      // Steelie: a ball bearing. All mirror, a little worn.
      float pit = n3(pl * 24. + seed * 9.);
      col = mix(refl, vec3(.4, .41, .43), .16 + .3 * smoothstep(.5, .8, pit)) * vec3(.84, .86, .9);
      col += refl * F * .2;
    } else if (kind > 1.5 && kind < 2.5 || kind > 4.5) {
      vec3 base;
      if (kind < 2.5) {
        // Agate: opaque bands, pulled while the glass was soft.
        float wv = n3(pl * 2.2 + seed * 5.);
        float s = pl.y * 4.2 + 3.2 * wv + 1.1 * n3(pl * 5. + seed);
        base = mix(vA, vB, smoothstep(.3, .7, .5 + .5 * sin(s * 3.1416)));
        base = mix(base, vT, smoothstep(.68, .8, n3(pl * 2.6 + seed * 2.)) * .85);
      } else {
        // Oxblood: dark red dragged through cream, edged in black.
        float wv = n3(pl * 1.6 + seed * 4.);
        float s = n3(vec3(pl.x * 1.3 + wv * 1.6, pl.y * 4.6 + wv * 3., pl.z * 1.3) + seed * 8.);
        base = mix(vA, vB, smoothstep(.46, .58, s));
        base = mix(base, vec3(.03, .02, .02), smoothstep(.72, .79, s) * .85);
        base = mix(base, vT, smoothstep(.3, .2, s) * .5);
      }
      vec3 Lp = normalize(vec3(0., uHalf.y, 0.) - vW);
      float dif = max(dot(N, Lp), 0.) * .78 + .3 + .12 * N.y;
      dif *= 1. - .6 * vLook.z * smoothstep(.2, 1.2, buried(vW, N));
      // Opaque glass still glows a little at the edge.
      col = base * dif + base * base * pow(1. - NV, 2.) * .25;
      col = mix(col, refl, F);
    } else {
      // Clear glass: through the ball and out the far side, upside down.
      vec3 T1 = refract(-V, N, .6667);
      float Lc = 2. * dot(T1, -N);
      vec3 P2 = vW + T1 * (Lc * vR);
      vec3 N2 = (P2 - vC) / vR;
      vec3 T2 = refract(T1, -N2, 1.5);
      if (dot(T2, T2) < .01) T2 = reflect(T1, -N2);
      vec3 back = env(P2, T2);
      vec3 dl = toLocal(T1);
      vec4 acc = vec4(0.);
      if (kind < .5) {
        float jit = h3(vec3(gl_FragCoord.xy, seed * 91.)) * .6 + .2;
        for (int k = 0; k < 14; k++) {
          float t = (float(k) + jit) / 14. * Lc;
          vec4 s = cats(pl + dl * t, seed);
          float lit = .42 + .58 * clamp((N.y + T1.y * t) * .6 + .55, 0., 1.);
          lit *= 1. - .4 * vLook.z;
          acc.rgb += (1. - acc.a) * s.a * s.rgb * lit * pow(vT, vec3(t * .5));
          acc.a += (1. - acc.a) * s.a;
        }
      } else if (kind < 1.5) {
        float dim = 1. - .4 * vLook.z;
        float bq = dot(pl, dl), cq = dot(pl, pl);
        float d1 = bq * bq - cq + .58, d2 = bq * bq - cq + .0729;   // shells of radius .76 and .27
        if (d1 > 0.) {
          float s1 = sqrt(d1);
          vec3 p = pl + dl * (-bq - s1);
          layer(acc, ribbon(p, seed), dim * (.5 + .5 * clamp(dot(p, toLocal(vec3(0., 1., 0.))) + .6, 0., 1.)));
          if (d2 > 0.) {
            p = pl + dl * (-bq - sqrt(d2));
            layer(acc, vec4(candy(p, seed), 1.), dim * (.45 + .55 * clamp(dot(p, toLocal(vec3(0., 1., 0.))) * 2.5 + .6, 0., 1.)));
          }
          p = pl + dl * (-bq + s1);
          layer(acc, ribbon(p, seed), dim * (.4 + .5 * clamp(dot(p, toLocal(vec3(0., 1., 0.))) + .6, 0., 1.)));
        }
      } else {
        // A clearie: nothing in it but a few seeds of air.
        for (int k = 0; k < 5; k++) {
          vec3 hb = vec3(h3(vec3(seed * 31., float(k), 1.)), h3(vec3(seed * 17., float(k), 2.)), h3(vec3(seed * 23., float(k), 3.)));
          vec3 b = (hb - .5) * 1.25;
          float rb = .018 + .035 * fract(hb.x * 7.);
          float tc = dot(b - pl, dl);
          float dd = length(pl + dl * tc - b);
          float inside = step(0., tc) * step(tc, Lc);
          float rim = smoothstep(rb, rb * .82, dd) - smoothstep(rb * .78, rb * .5, dd);
          acc.rgb += inside * rim * vec3(.5);
          acc.a = max(acc.a, inside * .25 * smoothstep(rb * 1.08, rb * .96, dd));
        }
      }
      vec3 through = back * pow(vT, vec3(Lc * .78));
      // A glass ball gathers the lamp into a hot crescent on its far side, opposite the highlight.
      vec3 Lq = normalize(vec3(0., uHalf.y, 0.) - vC);
      float far = max(dot(N2, -Lq), 0.), near = max(dot(N, -Lq), 0.);
      float focus = (pow(far, 5.) * .9 + pow(near, 3.) * smoothstep(.0, .6, NV) * .55) * (1. - .7 * vLook.z);
      through += focus * 1.5 * pow(vT, vec3(1.3)) * (.35 + vT);
      col = through * (1. - acc.a) + acc.rgb;
      col = mix(col, refl, F);
    }
    // The lamp itself, small and hard, on every one of them.
    vec3 Ls = normalize(vec3(0., uHalf.y, 0.) - vW);
    float glare = pow(max(dot(N, normalize(Ls + V)), 0.), 420.) * (1. - .5 * vLook.z);
    col += glare * (kind > 3.5 && kind < 4.5 ? 5. : 3.2);
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const netVertex = /* glsl */ `
  attribute vec2 aUT;
  uniform vec3 uMid;
  varying vec2 vUT;
  varying float vShade;
  void main(){
    vUT = aUT;
    vec3 n = normalize(position - uMid);
    vShade = .62 + .38 * clamp(n.y * .7 + .5, 0., 1.);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  }
`;
const netFragment = /* glsl */ `
  uniform float uPx;
  varying vec2 vUT;
  varying float vShade;
  void main(){
    // A knotted diamond net: two families of string, a knot wherever they cross.
    float a = 16. * vUT.x + vUT.y, b = 16. * vUT.x - vUT.y;
    float fa = abs(fract(a - .5) - .5) / max(fwidth(a), 1e-5);
    float fb = abs(fract(b - .5) - .5) / max(fwidth(b), 1e-5);
    float f = min(fa, fb);
    float line = 1. - smoothstep(uPx - .7, uPx + .7, f);
    float kr = uPx * 2.3;
    float kd = length(vec2(fa, fb));
    float knot = 1. - smoothstep(kr - .7, kr + .7, kd);
    float alpha = max(line, knot);
    if (alpha < .03) discard;
    // Round string: lighter down the middle.
    float across = knot > line ? kd / kr : f / uPx;
    vec3 twine = mix(vec3(.52, .38, .2), vec3(.2, .13, .06), clamp(across * across, 0., 1.) * .8);
    twine *= vShade * (gl_FrontFacing ? 1. : .5);
    gl_FragColor = vec4(twine, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const ropeVertex = /* glsl */ `
  attribute float aAlong;
  varying vec3 vN;
  varying vec3 vW;
  varying float vAlong;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vAlong = aAlong;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const ropeFragment = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  varying float vAlong;
  void main(){
    vec3 N = normalize(vN);
    // Laid twine: the strands show as a slow stripe along it.
    float ply = .5 + .5 * sin(vAlong * 520. + atan(N.z, N.x) * 2.);
    vec3 col = mix(vec3(.36, .25, .13), vec3(.62, .48, .29), ply);
    float lit = .34 + .7 * max((N.y + .45) / 1.45, 0.);
    gl_FragColor = vec4(col * lit, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Strong, glassworks colours.
const VIVID = [
  [0.96, 0.74, 0.04], [0.04, 0.22, 0.78], [0.8, 0.06, 0.05], [0.03, 0.5, 0.2], [0.96, 0.38, 0.02],
  [0.93, 0.93, 0.9], [0.42, 0.08, 0.58], [0.02, 0.58, 0.66], [0.9, 0.16, 0.42], [0.05, 0.05, 0.07],
];
const TINTS = [
  [0.1, 0.28, 0.86], [0.13, 0.6, 0.28], [0.9, 0.52, 0.1], [0.42, 0.86, 0.84], [0.92, 0.38, 0.55],
  [0.5, 0.2, 0.75], [0.75, 0.9, 0.3],
];
const NEAR_CLEAR = [[0.9, 0.97, 0.93], [0.95, 0.97, 0.98], [0.88, 0.95, 0.98], [0.97, 0.95, 0.86]];
const OPAQUE = [[0.93, 0.92, 0.88], [0.6, 0.78, 0.9], [0.95, 0.85, 0.5], [0.8, 0.9, 0.78], [0.94, 0.7, 0.66]];

export default {
  id: 'marbles',
  label: 'Bag of marbles',
  order: 10,
  create({ feel, half, scene, shake, cue, quality, renderer, reducedMotion: startCalm }) {
    Object.assign(feel, {
      mass: 1.15, grabResponse: 1.2, posFreq: 2.0, posDamp: 0.7, rotFreq: 1.4, rotDamp: 0.85,
      restitution: 0.03, wallFriction: 0.6, jellyFreq: 20, jellyDamp: 1, stretch: 0, squash: 0, maxStrain: 0.002,
    });
    const random = Math.random;
    const V = THREE.Vector3;
    const n = COUNT[quality];
    const sim = marbleSim(n, random);
    const RB = sim.info.radius;
    const object = new THREE.Group(); // everything is drawn in world space; nothing rides the body's matrix
    let seeded = false, calm = startCalm;

    // ---- the marbles ----
    const ball = new THREE.SphereGeometry(1, quality ? 30 : 22, quality ? 20 : 14);
    const marbleGeo = new THREE.InstancedBufferGeometry();
    marbleGeo.setIndex(ball.index);
    marbleGeo.setAttribute('position', ball.attributes.position);
    marbleGeo.instanceCount = n;
    const iPos = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const iQuat = new THREE.InstancedBufferAttribute(sim.q, 4).setUsage(THREE.DynamicDrawUsage);
    const iLook = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const colA = new Float32Array(n * 3), colB = new Float32Array(n * 3), colT = new Float32Array(n * 3);
    const caustic = new Float32Array(n * 4);
    const pick = (list: number[][]) => list[Math.floor(random() * list.length)];
    for (let i = 0; i < n; i++) {
      const kind = sim.look[i];
      let a = pick(VIVID), b = pick(VIVID), t = pick(NEAR_CLEAR), power = 0.75;
      if (kind === CATSEYE) { if (random() < 0.65) b = a; }
      else if (kind === SWIRL) { while (b === a) b = pick(VIVID); if (random() < 0.3) t = pick(TINTS).map((c) => 0.55 + 0.45 * c); }
      else if (kind === CLEARIE) { t = pick(TINTS); a = b = t; power = 1; }
      else if (kind === AGATE) { a = pick(OPAQUE); t = pick(VIVID); power = 0; }
      else if (kind === OXBLOOD) { a = [0.9, 0.86, 0.76]; b = [0.4, 0.025, 0.03]; t = [0.75, 0.6, 0.3]; power = 0; }
      else if (kind === STEELIE) power = 0;
      colA.set(a, i * 3); colB.set(b, i * 3); colT.set(t, i * 3);
      iLook.setXYZ(i, random(), kind, 1);
      // What its light looks like once it has been through the glass and onto the floor.
      const c = kind === CLEARIE ? t : [0.5 * a[0] + 0.5 * t[0], 0.5 * a[1] + 0.5 * t[1], 0.5 * a[2] + 0.5 * t[2]];
      caustic.set([c[0], c[1], c[2], power], i * 4);
    }
    marbleGeo.setAttribute('iPos', iPos);
    marbleGeo.setAttribute('iQuat', iQuat);
    marbleGeo.setAttribute('iLook', iLook);
    marbleGeo.setAttribute('iA', new THREE.InstancedBufferAttribute(colA, 3));
    marbleGeo.setAttribute('iB', new THREE.InstancedBufferAttribute(colB, 3));
    marbleGeo.setAttribute('iT', new THREE.InstancedBufferAttribute(colT, 3));
    const uPile = { value: new THREE.Vector4() };
    const marbleMaterial = new THREE.ShaderMaterial({
      vertexShader: marbleVertex, fragmentShader: marbleFragment,
      uniforms: { uHalf: { value: half }, uPile },
    });
    const marbles = new THREE.Mesh(marbleGeo, marbleMaterial);
    marbles.frustumCulled = false;
    scene.add(marbles);

    // ---- the net ----
    const netVerts = ROWS * (U + 1);
    const netPos = new THREE.BufferAttribute(new Float32Array(netVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const netUT = new Float32Array(netVerts * 2);
    const netIndex: number[] = [];
    for (let j = 0; j < ROWS; j++) {
      // Lattice rows, counted in meshes from the neck: the frill above it, the taut run down to
      // the pile, then over the pile to the gathered bottom.
      const t = j < FRILL ? -0.85 + 0.25 * j : j <= FRILL + TENT ? ((j - FRILL) / (TENT + 1)) * 2.6 : 2.6 + ((j - FRILL - TENT - 1) / (HULL - 1)) * 5.4;
      for (let i = 0; i <= U; i++) netUT.set([i / U, t], (j * (U + 1) + i) * 2);
      if (j < ROWS - 1) {
        for (let i = 0; i < U; i++) {
          const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1;
          netIndex.push(a, c, b, b, c, d);
        }
      }
    }
    const netGeo = new THREE.BufferGeometry();
    netGeo.setIndex(netIndex);
    netGeo.setAttribute('position', netPos);
    netGeo.setAttribute('aUT', new THREE.BufferAttribute(netUT, 2));
    const uMid = { value: new V() }, uPx = { value: 1.3 };
    const netMaterial = new THREE.ShaderMaterial({
      vertexShader: netVertex, fragmentShader: netFragment, uniforms: { uMid, uPx },
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
    });
    const net = new THREE.Mesh(netGeo, netMaterial);
    net.frustumCulled = false;
    net.renderOrder = 2;
    scene.add(net);
    const rho = new Float32Array(HULL * U), rho2 = new Float32Array(HULL * U);
    const cosT = new Float32Array(U + 1), sinT = new Float32Array(U + 1);
    for (let i = 0; i <= U; i++) { cosT[i] = Math.cos((i / U) * Math.PI * 2); sinT[i] = Math.sin((i / U) * Math.PI * 2); }

    // ---- the drawstring ----
    const ropeVerts = ROPES * ROPE_RINGS * ROPE_SIDES;
    const ropePos = new THREE.BufferAttribute(new Float32Array(ropeVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const ropeNormal = new THREE.BufferAttribute(new Float32Array(ropeVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const ropeAlong = new Float32Array(ropeVerts);
    const ropeIndex: number[] = [];
    for (let s = 0; s < ROPES; s++) {
      for (let i = 0; i < ROPE_RINGS; i++) {
        for (let j = 0; j < ROPE_SIDES; j++) {
          const a = (s * ROPE_RINGS + i) * ROPE_SIDES + j, b = (s * ROPE_RINGS + i) * ROPE_SIDES + ((j + 1) % ROPE_SIDES);
          ropeAlong[a] = (i / (ROPE_RINGS - 1)) * 0.3 + s;
          if (i < ROPE_RINGS - 1) ropeIndex.push(a, b, a + ROPE_SIDES, b, b + ROPE_SIDES, a + ROPE_SIDES);
        }
      }
    }
    const ropeGeo = new THREE.BufferGeometry();
    ropeGeo.setIndex(ropeIndex);
    ropeGeo.setAttribute('position', ropePos);
    ropeGeo.setAttribute('normal', ropeNormal);
    ropeGeo.setAttribute('aAlong', new THREE.BufferAttribute(ropeAlong, 1));
    const ropeMaterial = new THREE.ShaderMaterial({ vertexShader: ropeVertex, fragmentShader: ropeFragment, side: THREE.DoubleSide });
    const ropes = new THREE.Mesh(ropeGeo, ropeMaterial);
    ropes.frustumCulled = false;
    scene.add(ropes);
    // The cinch: a few turns of string round the gathered neck.
    const knotGeo = new THREE.TorusGeometry(0.02, 0.009, 6, 14);
    const knot = new THREE.Mesh(knotGeo, ropeMaterial);
    knot.frustumCulled = false;
    scene.add(knot);

    // ---- on the floor under each loose marble: its shadow, and the light it gathers ----
    const spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec4 iTint; attribute float iShade;
        varying vec2 vUv; varying vec4 vTint; varying float vShade;
        void main(){ vUv = position.xy; vTint = iTint; vShade = iShade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vTint; varying float vShade;
        void main(){
          float d = length(vUv);
          // A glass ball throws a soft shadow with a hot, coloured point of light in the middle of it.
          float shadow = vShade * (1. - smoothstep(.2, .85, d)) * mix(.52, .36, vTint.a);
          float hot = vTint.a * vShade * vShade * vShade * (exp(-d * d * 40.) * 1.5 + exp(-d * d * 6.) * .16);
          gl_FragColor = vec4(mix(vTint.rgb, vec3(1.), .12) * hot * .8, shadow * (1. - min(hot, 1.) * .6));
          #include <colorspace_fragment>
        }`,
    }), n);
    const spotTint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const spotShade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    spots.geometry.setAttribute('iTint', spotTint);
    spots.geometry.setAttribute('iShade', spotShade);
    spots.frustumCulled = false;
    spots.count = 0;
    spots.renderOrder = 1;
    scene.add(spots);

    // ---- a flash where glass meets something hard ----
    const glintPos = new THREE.BufferAttribute(new Float32Array(GLINTS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const glintLook = new THREE.BufferAttribute(new Float32Array(GLINTS * 2), 2).setUsage(THREE.DynamicDrawUsage); // size, fade
    const glintGeo = new THREE.BufferGeometry();
    glintGeo.setAttribute('position', glintPos);
    glintGeo.setAttribute('aLook', glintLook);
    const uHeight = { value: 1 };
    const glints = new THREE.Points(glintGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute vec2 aLook; uniform float uHeight; varying float vFade;
        void main(){
          vFade = aLook.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(2., aLook.x * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        varying float vFade;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float star = exp(-abs(p.x) * 16.) * exp(-abs(p.y) * 3.2) + exp(-abs(p.y) * 16.) * exp(-abs(p.x) * 3.2);
          float a = (star + exp(-dot(p, p) * 14.)) * vFade * (1. - smoothstep(.7, 1., length(p)));
          gl_FragColor = vec4(vec3(1., .98, .94) * a, a);
          #include <colorspace_fragment>
        }`,
    }));
    glints.frustumCulled = false;
    glints.renderOrder = 3;
    glintGeo.setDrawRange(0, 0);
    scene.add(glints);
    const glintPool = Array.from({ length: GLINTS }, () => ({ p: new V(), age: 9, size: 0 }));
    let glintNext = 0;

    const tmp = new V(), dir = new V(), e2 = new V(), mid = new V(), neckAt = new V(), wd = new V();
    const tan = new V(), nor = new V(), bin = new V();
    const ctrl = Array.from({ length: ROPE_NODES }, () => new V());
    const centre = Array.from({ length: ROPE_RINGS }, () => new V());
    const o = new THREE.Object3D();
    const UP = new V(0, 1, 0);
    const bufferSize = new THREE.Vector2();
    const pullV = new V();
    let bodyRef: { pos: THREE.Vector3; quat: THREE.Quaternion } | null = null;
    let midSet = false, rollIn = 0, rollLevel = 0, burstCool = 0, floorOf = 0;

    // The body collides as the pile does: as far as the marbles in the bag reach, less the
    // clearance they keep from a wall themselves, and never less than the bag's dense middle.
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const len = direction.length() || 1;
      let e = RB * 0.62;
      if (bodyRef) {
        wd.copy(direction).multiplyScalar(1 / len).applyQuaternion(bodyRef.quat);
        const full = sim.info.inBag / n;
        e = Math.min(RB + 0.02, Math.max(0.12 + 0.15 * full, sim.extent(bodyRef.pos, wd) - 0.03));
      }
      local.copy(direction).multiplyScalar(e / len);
    };

    /** How far the net stands off the pile's middle along unit `d`: over every marble it has to clear. */
    function wrap(origin: THREE.Vector3, d: THREE.Vector3, least: number) {
      const { x, r, state } = sim;
      let best = least;
      for (let i = 0; i < n; i++) {
        if (state[i] !== BAG) continue;
        const i3 = i * 3;
        const ox = x[i3] - origin.x, oy = x[i3 + 1] - origin.y, oz = x[i3 + 2] - origin.z;
        const b = ox * d.x + oy * d.y + oz * d.z;
        const R = r[i] + PAD;
        const disc = b * b - (ox * ox + oy * oy + oz * oz) + R * R;
        if (disc < 0) continue;
        const t = b + Math.sqrt(disc) - PAD * 0.72;
        if (t > best) best = t;
      }
      return best;
    }

    function writeNet(c: THREE.Vector3, dt: number) {
      const { neck, side, info } = sim;
      const P = netPos.array as Float32Array;
      e2.crossVectors(neck, side);
      // The middle of what is in the bag, eased so a marble dropping in does not make the net jump.
      tmp.copy(sim.centroid);
      if (!midSet) { mid.copy(tmp); midSet = true; } else mid.lerp(tmp, 1 - Math.exp(-dt * 26));
      const full = info.inBag / n;
      const least = 0.045 + 0.1 * Math.min(1, full * 2.5);
      const open = info.open;
      const bow = 1 + 0.7 * open;
      neckAt.copy(c).addScaledVector(neck, sim.mouthHeight());
      neckAt.x = THREE.MathUtils.clamp(neckAt.x, -half.x + 0.03, half.x - 0.03);
      neckAt.y = THREE.MathUtils.clamp(neckAt.y, -half.y + 0.03, half.y - 0.1);
      neckAt.z = THREE.MathUtils.clamp(neckAt.z, -half.z + 0.03, half.z - 0.03);

      // Over the pile.
      for (let h = 0; h < HULL; h++) {
        const phi = PHI0 + ((Math.PI - PHI0) * h) / (HULL - 1);
        const cp = Math.cos(phi), sp = Math.sin(phi);
        for (let i = 0; i < U; i++) {
          dir.set(
            neck.x * cp + (side.x * cosT[i] + e2.x * sinT[i]) * sp,
            neck.y * cp + (side.y * cosT[i] + e2.y * sinT[i]) * sp,
            neck.z * cp + (side.z * cosT[i] + e2.z * sinT[i]) * sp,
          );
          rho[h * U + i] = wrap(mid, dir, least);
        }
      }
      // String pulls straight across a gap between two marbles, it does not dip into it.
      for (let h = 0; h < HULL; h++) {
        for (let i = 0; i < U; i++) {
          const l = rho[h * U + ((i + U - 1) % U)], r = rho[h * U + ((i + 1) % U)];
          const up = rho[Math.max(0, h - 1) * U + i], dn = rho[Math.min(HULL - 1, h + 1) * U + i];
          rho2[h * U + i] = Math.max(rho[h * U + i], (l + r + up + dn) * 0.25);
        }
      }
      for (let h = 0; h < HULL; h++) {
        const phi = PHI0 + ((Math.PI - PHI0) * h) / (HULL - 1);
        const cp = Math.cos(phi), sp = Math.sin(phi);
        const row = (FRILL + 1 + TENT + h) * (U + 1);
        for (let i = 0; i <= U; i++) {
          const k = i % U, d = rho2[h * U + k];
          const v = (row + i) * 3;
          P[v] = mid.x + (neck.x * cp + (side.x * cosT[k] + e2.x * sinT[k]) * sp) * d;
          P[v + 1] = mid.y + (neck.y * cp + (side.y * cosT[k] + e2.y * sinT[k]) * sp) * d;
          P[v + 2] = mid.z + (neck.z * cp + (side.z * cosT[k] + e2.z * sinT[k]) * sp) * d;
        }
      }
      // From the pile up to the neck: taut, except where a marble on top holds it out.
      const ring0 = (FRILL + 1 + TENT) * (U + 1);
      for (let i = 0; i <= U; i++) {
        const k = i % U;
        const ex = side.x * cosT[k] + e2.x * sinT[k], ey = side.y * cosT[k] + e2.y * sinT[k], ez = side.z * cosT[k] + e2.z * sinT[k];
        // Shut, the mouth is gathered to a point. Burst, it gapes: a slack, lopsided opening.
        const a = (k / U) * Math.PI * 2;
        const neckR = 0.015 + open * 0.085 * (1 + 0.3 * Math.sin(2 * a + 0.7) + 0.2 * Math.sin(3 * a + 2));
        const dip = open * 0.04 * Math.sin(a + 1.3);
        const nx = neckAt.x + ex * neckR + neck.x * dip, ny = neckAt.y + ey * neckR + neck.y * dip, nz = neckAt.z + ez * neckR + neck.z * dip;
        const hv = (ring0 + i) * 3;
        for (let j = 0; j <= TENT; j++) {
          const s = Math.pow(j / (TENT + 1), bow);
          const v = ((FRILL + j) * (U + 1) + i) * 3;
          let px = nx + (P[hv] - nx) * s, py = ny + (P[hv + 1] - ny) * s, pz = nz + (P[hv + 2] - nz) * s;
          if (j > 0 && info.inBag) {
            dir.set(px - mid.x, py - mid.y, pz - mid.z);
            const len = dir.length();
            if (len > 1e-5) {
              dir.multiplyScalar(1 / len);
              const out = wrap(mid, dir, 0);
              if (out > len) { px = mid.x + dir.x * out; py = mid.y + dir.y * out; pz = mid.z + dir.z * out; }
            }
          }
          P[v] = px; P[v + 1] = py; P[v + 2] = pz;
        }
        // Above the drawstring the spare net stands up in a pleated tuft; let go, it flops open.
        for (let f = 0; f < FRILL; f++) {
          const up = (FRILL - f) / FRILL;
          const pleat = 1 + 0.35 * Math.sin(k * ((Math.PI * 2 * 7) / U) + f * 1.3);
          const rad = neckR + (0.01 + 0.042 * up * up) * pleat * (1 - 0.3 * open);
          const high = (0.02 + 0.07 * up) * (1 - 1.25 * open) + dip;
          const v = (f * (U + 1) + i) * 3;
          P[v] = neckAt.x + ex * rad + neck.x * high;
          P[v + 1] = neckAt.y + ey * rad + neck.y * high - 0.03 * open * up;
          P[v + 2] = neckAt.z + ez * rad + neck.z * high;
        }
      }
      netPos.needsUpdate = true;
      uMid.value.copy(mid);
      knot.position.copy(neckAt);
      knot.quaternion.setFromUnitVectors(UP, neck);
      knot.rotateX(Math.PI / 2);
      knot.scale.setScalar(Math.max(0.001, 1 - open * 1.6)).setZ(1.5 * Math.max(0.001, 1 - open * 1.6));
      knot.updateMatrix();
    }

    function writeRopes() {
      const P = ropePos.array as Float32Array, Nn = ropeNormal.array as Float32Array;
      for (let s = 0; s < ROPES; s++) {
        for (let k = 0; k < ROPE_NODES; k++) ctrl[k].fromArray(sim.rope, (s * ROPE_NODES + k) * 3);
        let m = 0;
        for (let i = 0; i < ROPE_NODES - 1; i++) {
          const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ROPE_NODES - 1, i + 2)];
          const steps = i === ROPE_NODES - 2 ? ROPE_SUB + 1 : ROPE_SUB;
          for (let j = 0; j < steps; j++) {
            const t = j / ROPE_SUB, t2 = t * t, t3 = t2 * t;
            centre[m++].set(
              0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3),
              0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3),
              0.5 * (2 * p1.z + (p2.z - p0.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (3 * p1.z - p0.z - 3 * p2.z + p3.z) * t3),
            );
          }
        }
        nor.set(0.31, 0.83, 0.46);
        for (let i = 0; i < ROPE_RINGS; i++) {
          tan.subVectors(centre[Math.min(ROPE_RINGS - 1, i + 1)], centre[Math.max(0, i - 1)]).normalize();
          nor.addScaledVector(tan, -nor.dot(tan));
          if (nor.lengthSq() < 1e-6) nor.set(tan.y, tan.z, tan.x).addScaledVector(tan, -nor.dot(tan));
          nor.normalize();
          bin.crossVectors(tan, nor);
          // Each end is finished with a stopper knot.
          const end = ROPE_RINGS - 1 - i;
          const rad = end === 0 ? 0.007 : end < 3 ? 0.015 : 0.0068;
          for (let j = 0; j < ROPE_SIDES; j++) {
            const t = (j / ROPE_SIDES) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
            const v = ((s * ROPE_RINGS + i) * ROPE_SIDES + j) * 3;
            const nx = nor.x * cs + bin.x * sn, ny = nor.y * cs + bin.y * sn, nz = nor.z * cs + bin.z * sn;
            P[v] = centre[i].x + nx * rad; P[v + 1] = centre[i].y + ny * rad; P[v + 2] = centre[i].z + nz * rad;
            Nn[v] = nx; Nn[v + 1] = ny; Nn[v + 2] = nz;
          }
        }
      }
      ropePos.needsUpdate = ropeNormal.needsUpdate = true;
    }

    function glint(px: number, py: number, pz: number, size: number) {
      const g = glintPool[glintNext++ % GLINTS];
      g.p.set(px, py, pz);
      g.age = 0;
      g.size = size;
    }

    const skin: Skin = {
      object,
      color: new THREE.Color(0.4, 0.5, 0.52),
      shadow: 0.5,
      shadowSize: RB / 0.45,
      caustic: 0.1,
      fixedUpdate({ dt, body }) {
        bodyRef = body;
        body.shapeSupport = support;
        if (!seeded) { sim.reset(body.pos, half); seeded = true; }
        sim.step(dt, body.pos, body.vel, body.spin, half);
        // Forty marbles arriving at one side of the net take the bag with them.
        pullV.copy(sim.pull).clampLength(0, 0.3);
        body.vel.add(pullV);
        // An emptied bag is a scrap of net: nothing to it.
        feel.mass = 0.75 + 0.4 * (sim.info.inBag / n);
      },
      update({ dt, body, quality: live, reducedMotion }) {
        if (!seeded) { bodyRef = body; sim.reset(body.pos, half); seeded = true; }
        calm = reducedMotion;
        const { info, x, r, state } = sim;
        renderer.getDrawingBufferSize(bufferSize);
        uHeight.value = bufferSize.y;
        uPx.value = Math.max(0.75, (0.0021 * bufferSize.y) / (2 * half.y) * (live ? 1 : 1.15));
        floorOf = -half.y;

        // ---- the bag hits a wall ----
        burstCool -= dt;
        for (const hit of body.hits) {
          if (hit.speed < 0.9) continue;
          shake(Math.min(0.75, hit.speed * 0.13 * (0.35 + 0.65 * (info.inBag / n))));
          if (hit.speed > BURST_AT && burstCool <= 0 && info.inBag > 0) {
            const out = sim.burst(Math.min(1, (hit.speed - BURST_AT) / 2.6), hit.normal);
            if (out) {
              burstCool = 0.5;
              cue?.('clack', hit.point.x, 1);
            }
          }
        }

        // ---- what the marbles did this frame ----
        let clack = 0, clackX = 0, bounce = 0, bounceX = 0, caught = false;
        for (let i = 0; i < info.eventCount; i++) {
          const e = sim.events[i];
          if (e.front) continue;
          if (e.kind === CLACK) {
            // The net muffles what happens inside it.
            const level = Math.min(1, e.speed / 4.5) * (e.bagged ? 0.55 : 1);
            if (level > clack) { clack = level; clackX = e.x; }
            if (!e.bagged && e.speed > 1.6 && !calm) glint(e.x, e.y, e.z, 0.05 + 0.02 * Math.min(4, e.speed));
          } else if (e.kind === BOUNCE) {
            // Bigger marbles land harder, and lower.
            const level = Math.min(1, (e.speed / 5) * (0.6 + 6 * e.size));
            if (level > bounce) { bounce = level; bounceX = e.x; }
            if (e.speed > 2.2 && !calm) glint(e.x, e.y, e.z, 0.045 + 0.018 * Math.min(4, e.speed));
          } else if (e.kind === CATCH) caught = true;
          else if (e.kind === CINCHED) cue?.('clack', e.x, 0.3);
        }
        info.eventCount = 0;
        if (clack > 0.1) cue?.('clack', clackX, 0.2 + 0.8 * clack);
        else if (caught) cue?.('clack', body.pos.x, 0.34);
        if (bounce > 0.12) cue?.('marbleBounce', bounceX, 0.2 + 0.8 * bounce);
        // Marbles rolling across the floor.
        rollLevel += (info.rolling - rollLevel) * Math.min(1, dt * 8);
        rollIn -= dt;
        if (rollLevel > 0.9 && rollIn <= 0) {
          rollIn = 0.24;
          cue?.('marbleRoll', 0, Math.min(1, 0.12 + rollLevel / 14));
        }

        // ---- pose ----
        const full = info.inBag / n;
        skin.shadowSize = (0.12 + (RB - 0.12) * full) / 0.45;
        skin.shadow = 0.2 + 0.3 * full;
        skin.caustic = 0.1 * full;
        const A = iPos.array as Float32Array;
        const light = half.y;
        let spot = 0, px = 0, py = 0, pz = 0;
        for (let i = 0; i < n; i++) {
          const i3 = i * 3, i4 = i * 4;
          A[i4] = x[i3]; A[i4 + 1] = x[i3 + 1]; A[i4 + 2] = x[i3 + 2]; A[i4 + 3] = r[i];
          const inBag = state[i] === BAG;
          const was = iLook.getZ(i);
          iLook.setZ(i, was + ((inBag ? 1 : 0) - was) * Math.min(1, dt * 9));
          if (inBag) { px += x[i3]; py += x[i3 + 1]; pz += x[i3 + 2]; continue; }
          // The spot on the floor that the ceiling light throws it onto.
          const height = x[i3 + 1] - r[i] - floorOf;
          const k = (light - floorOf) / Math.max(0.2, light - x[i3 + 1]);
          o.position.set(x[i3] * k, floorOf + 0.003, x[i3 + 2] * k);
          o.position.x = THREE.MathUtils.clamp(o.position.x, -half.x, half.x);
          o.position.z = THREE.MathUtils.clamp(o.position.z, -half.z, half.z);
          o.rotation.set(-Math.PI / 2, 0, 0);
          o.scale.setScalar(r[i] * (1.7 + height * 0.9));
          o.updateMatrix();
          spots.setMatrixAt(spot, o.matrix);
          spotShade.setX(spot, Math.exp(-height * 1.7));
          spotTint.setXYZW(spot++, caustic[i4], caustic[i4 + 1], caustic[i4 + 2], caustic[i4 + 3]);
        }
        spots.count = spot;
        spots.instanceMatrix.needsUpdate = spotTint.needsUpdate = spotShade.needsUpdate = true;
        iPos.needsUpdate = iQuat.needsUpdate = iLook.needsUpdate = true;
        if (info.inBag) uPile.value.set(px / info.inBag, py / info.inBag, pz / info.inBag, RB * (0.35 + 0.5 * full));
        else uPile.value.set(0, 0, 0, 0.001);

        writeNet(body.pos, dt);
        writeRopes();

        // ---- glints ----
        const G = glintPos.array as Float32Array, GL = glintLook.array as Float32Array;
        let live2 = 0;
        for (const g of glintPool) {
          if (g.age > 0.14) continue;
          g.age += dt;
          G[live2 * 3] = g.p.x; G[live2 * 3 + 1] = g.p.y; G[live2 * 3 + 2] = g.p.z;
          GL[live2 * 2] = g.size * (0.6 + g.age * 5);
          GL[live2 * 2 + 1] = Math.max(0, 1 - g.age / 0.14);
          live2++;
        }
        glintGeo.setDrawRange(0, live2);
        glintPos.needsUpdate = glintLook.needsUpdate = true;
      },
      resize() {
        // The sim keeps every marble inside the live room; only the flashes are tied to old walls.
        for (const g of glintPool) g.age = 9;
        glintGeo.setDrawRange(0, 0);
      },
      dispose() {
        for (const m of [marbles, net, ropes, knot, spots, glints]) m.removeFromParent();
        for (const g of [ball, marbleGeo, netGeo, ropeGeo, knotGeo, spots.geometry, glintGeo]) g.dispose();
        for (const m of [marbleMaterial, netMaterial, ropeMaterial, spots.material, glints.material]) (m as THREE.Material).dispose();
        spots.dispose();
      },
    };
    return skin;
  },
} satisfies SkinDef;
