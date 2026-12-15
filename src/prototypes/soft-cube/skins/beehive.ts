// A beehive: an old coiled straw skep, the colony that lives in it (beeSim.ts) and what a beating
// does to it (hiveSim.ts). Everything is made here, in code.
//
// The bees are the material. Most of them are inside. Slam the hive and the shell cracks where it
// was struck: straw splits, a hole opens onto the comb, lumps of comb break away and lie oozing on
// the floor, and the colony pours out of the flight hole and the fresh break, chases the hive
// round the room and balls round it when it stops. Honey wells out of the breaks, runs down the
// straw and hangs in strands from the lowest point. Leave it alone and they stream back in, beard
// round the hole, and wax the damage shut.
import * as THREE from 'three';
import { beeSim, COIL, COIL_R, HIVE_BOTTOM, HIVE_TOP, HOLE_TH, HOLE_Y, INSIDE, hivePoint, hiveRadius, hiveRelief } from './beeSim';
import { CHUNKS, RUNNERS, STRANDS, TRAIL, WOUNDS, hiveSim } from './hiveSim';
import type { SkinDef } from './types';

const TAU = Math.PI * 2;
const TH0 = Math.PI / 2, Y0 = 0.03; // the old break in the front (toward the glass)
const BEE = 0.062;
const SPLATS = 22, BITS = 260;
const CELLS = 88; // comb cells round the hive: a whole number, so the pattern has no seam
const RIB = 3, RINGS = 9, SIDES = 6;

const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ragged = (th: number, y: number) => Math.sin(7 * th + 3) + 0.6 * Math.sin(13 * th - y * 31) + 0.5 * Math.sin(y * 47 + th * 5);
const gashDistance = (th: number, y: number) => Math.hypot((th - TH0) / 0.65, (y - Y0) / 0.21) + ragged(th, y) * 0.06;

/** The straw shell: local position for an angle and height. The same shapes are redrawn, sharper, in the shader. */
function shell(th: number, y: number, out: THREE.Vector3) {
  const base = hiveRadius(y);
  let r = base + hiveRelief(th, y);
  r -= ramp(0, 0.13, base) * 0.07 * ramp(1.02, 0.84, gashDistance(th, y));
  r -= 0.05 * ramp(1, 0.6, Math.hypot((th - HOLE_TH) / 0.17, (y - HOLE_Y) / 0.045));
  // An old skep sits a little crooked.
  return out.set(r * Math.cos(th) + 0.035 * y * y, y, r * Math.sin(th) - 0.02 * y);
}

function hiveGeometry() {
  const NU = 200, NV = 132;
  const pos = new Float32Array((NU + 1) * (NV + 1) * 3), surf = new Float32Array((NU + 1) * (NV + 1) * 2);
  const index: number[] = [];
  const v = new THREE.Vector3();
  for (let j = 0; j <= NV; j++) {
    const y = HIVE_BOTTOM + (HIVE_TOP - HIVE_BOTTOM) * (0.5 - 0.5 * Math.cos((Math.PI * j) / NV));
    for (let i = 0; i <= NU; i++) {
      const th = (i / NU) * TAU, n = j * (NU + 1) + i;
      shell(th, y, v).toArray(pos, n * 3);
      surf[n * 2] = th; surf[n * 2 + 1] = y;
      if (i < NU && j < NV) index.push(n, n + NU + 1, n + 1, n + 1, n + NU + 1, n + NU + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Close the seam: the first and last columns are the same line of straw.
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let j = 0; j <= NV; j++) {
    const a = j * (NU + 1), b = a + NU;
    v.set(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize();
    nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** One bee, nose toward +z, a unit long: abdomen, thorax, head and two wings folded back. */
function beeGeometry(fine: boolean) {
  const pos: number[] = [], nrm: number[] = [], part: number[] = [], index: number[] = [];
  const n = new THREE.Vector3();
  function blob(cz: number, rx: number, ry: number, rz: number, seg: number, rings: number, tail = 0) {
    const start = pos.length / 3;
    for (let j = 0; j <= rings; j++) {
      const lat = (j / rings) * Math.PI, sz = Math.cos(lat), sr = Math.sin(lat);
      const pinch = 1 - tail * Math.max(0, -sz) ** 2; // the abdomen comes to a point
      for (let i = 0; i <= seg; i++) {
        const lon = (i / seg) * TAU, x = Math.cos(lon) * sr * pinch, y = Math.sin(lon) * sr * pinch;
        pos.push(x * rx, y * ry, cz + sz * rz);
        n.set(x / rx, y / ry, sz / rz).normalize();
        nrm.push(n.x, n.y, n.z);
        part.push(0);
        if (i < seg && j < rings) {
          const a = start + j * (seg + 1) + i;
          index.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
        }
      }
    }
  }
  // The low tier gets a bee of about half the triangles: at that size nobody can tell.
  blob(-0.2, 0.17, 0.16, 0.31, fine ? 7 : 5, fine ? 5 : 3, 0.55);
  blob(0.13, 0.165, 0.17, 0.17, fine ? 7 : 5, fine ? 4 : 3);
  blob(0.36, 0.125, 0.115, 0.1, fine ? 6 : 4, fine ? 3 : 2);
  for (const side of [1, -1]) {
    const start = pos.length / 3;
    pos.push(side * 0.06, 0.13, 0.12, side * 0.22, 0.17, -0.02, side * 0.2, 0.16, -0.5, side * 0.03, 0.15, -0.42);
    for (let k = 0; k < 4; k++) { nrm.push(0, 1, 0); part.push(side > 0 ? 1 : 2); }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setIndex(index);
  return g;
}

/** A lump of comb, a unit across and about 0.3 thick: a ragged slab, cells on both faces. */
function chunkGeometry() {
  const N = 9, pos: number[] = [], nrm: number[] = [];
  // Broken, not cut: every corner at its own distance, the two faces torn to different outlines.
  const rim = (k: number, top: boolean) => {
    const j = ((k % N) + N) % N, w = Math.sin(j * 12.9898 + (top ? 1 : 4.1)) * 43758.5453, u = w - Math.floor(w);
    const a = ((j + 0.5 * (u - 0.5)) / N) * TAU, r = 0.5 * (0.5 + 0.5 * u) * (top ? 1 : 0.86);
    return [Math.cos(a) * r, (top ? 0.15 : -0.15) + 0.05 * Math.sin(j * 2.3), Math.sin(a) * r] as const;
  };
  const tri = (a: readonly number[], b: readonly number[], c: readonly number[]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    pos.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) nrm.push(nx / l, ny / l, nz / l);
  };
  for (let k = 0; k < N; k++) {
    const a = rim(k, true), b = rim(k + 1, true), c = rim(k, false), d = rim(k + 1, false);
    tri([0, 0.16, 0], b, a);
    tri([0, -0.16, 0], c, d);
    tri(a, b, d); tri(a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return g;
}

const hexLib = /* glsl */ `
  float hvHash(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031,.103,.0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float hvNoise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hvHash(i), hvHash(i+vec2(1,0)), f.x), mix(hvHash(i+vec2(0,1)), hvHash(i+1.), f.x), f.y);
  }
  // Nearest hexagon: xy from its centre, zw its id.
  vec4 hvHex(vec2 p){
    const vec2 s = vec2(1., 1.7320508);
    vec4 hc = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5;
    vec4 h = vec4(p - hc.xy * s, p - (hc.zw + .5) * s);
    return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + .5);
  }
`;

// The breaks knocked into the shell. Shared by the vertex stage (which dents it) and the fragment
// stage (which draws the cracks, the comb behind and the wax over it), so the two always agree.
const woundLib = /* glsl */ `
  uniform vec4 uWound[${WOUNDS}];  // centre on the shell (hive space), radius
  uniform vec4 uWoundS[${WOUNDS}]; // damage, wax, seed, angle
  // x: distance in units of the smashed patch's ragged edge (< 1 is inside it); y: distance;
  // z: angle round the break; w: the smashed patch's radius (0 while it is only cracked).
  vec4 hvWoundAt(int k, vec3 obj, vec2 surf){
    vec4 w = uWound[k], s = uWoundS[k];
    float dist = length(obj - w.xyz);
    float du = surf.x - s.w; du -= 6.2831853 * floor(du / 6.2831853 + .5);
    float ang = atan(surf.y - w.y, du * .37);
    float rag = .5 * sin(ang * 3. + s.z * 20.) + .3 * sin(ang * 7. + s.z * 50.) + .2 * sin(ang * 13. + s.z * 7.);
    float rb = w.w * smoothstep(.3, .95, s.x);
    return vec4(dist / max(rb * (1. + .24 * rag), 1e-4), dist, ang, rb);
  }
`;

const hiveVertex = /* glsl */ `
  {
    float dent = 0.;
    for (int k = 0; k < ${WOUNDS}; k++) {
      if (uWoundS[k].x <= 0.) continue;
      vec4 q = hvWoundAt(k, position, aSurf);
      dent = max(dent, smoothstep(1.12, .7, q.x) * step(1e-3, q.w) * (.03 + .05 * uWoundS[k].x) * (1. - .6 * uWoundS[k].y));
    }
    transformed -= objectNormal * dent;
  }
`;

const hiveHead = /* glsl */ `
  varying vec2 vSurf; varying vec3 vObj;
  float hvH, hvRough, hvWet, hvFlat; vec3 hvEmit;
  ${hexLib}
  ${woundLib}
  vec3 hvBump(vec3 at, vec3 n, float h){
    vec3 sx = dFdx(at), sy = dFdy(at);
    vec3 r1 = cross(sy, n), r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    return normalize(abs(det) * n - grad);
  }
`;

const hiveColor = /* glsl */ `
  {
    float th = vSurf.x, y = vSurf.y;
    float rag = sin(7.*th+3.) + .6*sin(13.*th - y*31.) + .5*sin(y*47. + th*5.);
    float gd = length(vec2((th - ${TH0.toFixed(5)}) / .65, (y - ${Y0.toFixed(3)}) / .21)) + rag * .06;
    float gash = smoothstep(.95, .88, gd);
    float lip = smoothstep(1.1, .98, gd) * (1. - gash);
    float shade = mix(.5, 1., smoothstep(.95, .55, gd));          // the shell shades its own inside

    // ---- the breaks: cracks running out from where it was struck, a hole onto the comb, new wax ----
    float waxed = 0., crackRaw = 0., crackWax = 0., fringe = 0., fresh0 = 0.;
    hvFlat = 0.;
    for (int k = 0; k < ${WOUNDS}; k++) {
      float dm = uWoundS[k].x;
      if (dm <= 0.) continue;
      vec4 q = hvWoundAt(k, vObj, vSurf);
      float reach = uWound[k].w * (.7 + 1.9 * dm);
      if (q.y > reach * 1.3) continue;
      float wx = uWoundS[k].y, seed = uWoundS[k].z, has = step(1e-3, q.w);
      float broken = smoothstep(1., .93, q.x) * has;
      float open = smoothstep(1., .9, q.x / max(1. - wx, 1e-3)) * has * step(wx, .999);
      float wob = q.z + .16 * sin(q.y * 55. + seed * 30.) + .09 * sin(q.y * 131. + seed * 11.);
      float ca = wob * 9. / 6.2831853 + seed * 3.;
      float len = reach * (.3 + .7 * hvHash(vec2(mod(floor(ca), 9.), seed * 91.)));
      float lined = abs(fract(ca) - .5) * (6.2831853 / 9.) * q.y;
      float wd = mix(.01, .002, clamp(q.y / len, 0., 1.)) * (.6 + dm);
      float within = smoothstep(len, len * .93, q.y) * (1. - broken);
      float crack = smoothstep(wd, wd * .45, lined) * within;
      crackRaw = max(crackRaw, crack * (1. - wx));
      crackWax = max(crackWax, crack * wx);
      // Either side of a split the straw is sprung and torn pale.
      fringe = max(fringe, smoothstep(wd * 3.5 + .004, wd, lined) * within * (1. - crack) * (1. - .7 * wx));
      fresh0 = max(fresh0, open);
      waxed = max(waxed, broken * (1. - open) * mix(.55, 1., smoothstep(0., .5, dm)));
      if (open > gash) shade = mix(shade, mix(.42, 1., smoothstep(1., .4, q.x / max(1. - wx, 1e-3))), open);
      gash = max(gash, open);
      lip = max(lip, smoothstep(1.24, 1., q.x) * (1. - broken) * has);
      hvFlat = max(hvFlat, smoothstep(1.25, 1.08, q.x) * has);
    }
    lip *= 1. - gash;

    // ---- straw rope, coiled, stitched to the turn below with split cane ----
    float cph = (y + .45) / ${COIL.toFixed(3)} + th / 6.2831853;
    float f = fract(cph), ci = floor(cph);
    float rope = sqrt(max(0., 1. - (2.*f - 1.) * (2.*f - 1.)));
    float strand = hvNoise(vec2(th*13. + ci*7., f*34. + ci*3.)) * .55 + hvNoise(vec2(th*55. + ci, f*70.)) * .45;
    float bind = smoothstep(.74, .9, sin(th*44. + ci*2.4 + f*1.7 + 1.3*hvNoise(vec2(th*6., ci)))) * smoothstep(.05, .4, rope);
    vec3 col = mix(vec3(.13,.075,.026), vec3(.55,.37,.15), strand);
    col = mix(col, vec3(.6,.46,.26) * (.7 + .4*strand), bind * .75);
    col *= mix(.1, 1., pow(rope, .9));                            // dirt packed into the grooves
    float weather = hvNoise(vec2(th*3., y*6.));
    col *= mix(.4, 1.08, weather);
    // Old straw goes grey where the rain has had it, and some turns were bound in with darker stuff.
    col = mix(col, vec3(dot(col, vec3(.4,.5,.1))) * vec3(.95,.93,.88), .55 * smoothstep(.35, .8, hvNoise(vec2(th*2.2 + 9., y*4. + ci*.3))));
    col *= mix(.72, 1.06, hvHash(vec2(ci, 3.)));
    col = mix(col, vec3(.17,.09,.03), smoothstep(.5, .86, hvNoise(vec2(th*9. + 4., y*17.))) * .7);   // propolis and soot
    // Grime that has run down it for years, soot settled on the crown, damp and green at the skirt.
    float streak = smoothstep(.5, .85, hvNoise(vec2(th*34., y*2.2 + 5.))) * smoothstep(.46, .1, y) * smoothstep(-.42, -.3, y);
    col *= 1. - .5 * streak;
    col *= mix(1., .5, smoothstep(.22, .42, y + .08 * weather));
    col = mix(col, col * vec3(.48,.44,.3), smoothstep(-.22, -.44, y) * .8);
    col = mix(col, vec3(.1,.11,.05), smoothstep(-.3, -.45, y - .06 * weather) * smoothstep(.5, .75, hvNoise(vObj.xz * 9.)) * .4);
    {
      // Underneath, the rope is coiled flat in a spiral, and it has stood on wet boards.
      float rr = length(vObj.xz), bf = fract(rr / ${COIL.toFixed(3)} - th / 6.2831853);
      float brope = sqrt(max(0., 1. - (2.*bf - 1.) * (2.*bf - 1.)));
      float fibre = hvNoise(vObj.xz * 60.) * .5 + hvNoise(vObj.zx * 190.) * .5;
      vec3 base = mix(vec3(.09,.055,.025), vec3(.36,.26,.12), fibre) * mix(.12, 1., brope) * mix(.6, 1., hvNoise(vObj.xz * 7.));
      float under = smoothstep(-.425, -.44, y);
      col = mix(col, base, under);
      hvH = mix(hvH, fibre * .004, under);
    }
    // Broken ends of straw standing proud of the rope.
    float fleck = step(.955, hvHash(floor(vec2(th*150., cph*7.)))) * rope;
    col = mix(col, vec3(.72,.6,.36), fleck * .8);
    hvH = strand * .0035 + bind * .003 + fleck * .004;
    hvRough = .92 - bind * .18;
    hvWet = 0.;
    hvEmit = vec3(0.);

    // ---- old honey, long dried, down the straw under the old break ----
    float dcol = th * 26., dr = hvHash(vec2(floor(dcol), 4.)), dx = fract(dcol) - .5;
    float under = smoothstep(.62, .46, abs(th - ${TH0.toFixed(5)}));
    float slen = max(0., dr - .2) * .3 * under;
    float yTop = ${Y0.toFixed(3)} - .2 * sqrt(max(0., 1. - pow((th - ${TH0.toFixed(5)}) / .65, 2.)));
    float along = (yTop - y) / max(slen, 1e-4);
    float stain = step(0., along) * step(along, 1.) * smoothstep(.34, .1, abs(dx) / mix(1., .5, clamp(along, 0., 1.))) * (1. - gash);
    col = mix(col, vec3(.3,.13,.02), stain * .75);
    hvRough = mix(hvRough, .3, stain);
    hvWet = stain * .5;

    // ---- the torn edge: broken straw ends, wax and propolis ----
    vec3 torn = mix(vec3(.14,.08,.035), vec3(.8,.66,.38), hvNoise(vec2(th*130., y*210.)));
    col = mix(col, torn, lip * .85);
    hvH += lip * hvNoise(vec2(th*90., y*150.)) * .007;

    // ---- cracks: black and raw, then filled pale with wax ----
    col = mix(col, mix(vec3(.2,.12,.05), vec3(.85,.72,.45), hvNoise(vec2(th*170., y*260.))), fringe * .7);
    hvH += fringe * hvNoise(vec2(th*120., y*190.)) * .006;
    col = mix(col, vec3(.018,.01,.005), crackRaw);
    col = mix(col, vec3(.84,.7,.4), crackWax * .9);
    hvH -= crackRaw * .006;
    hvH += crackWax * .002;
    hvRough = mix(hvRough, .45, crackWax);

    // ---- comb ----
    vec2 cp = vec2(th * ${(CELLS / TAU).toFixed(5)}, y * ${(CELLS / (TAU * 0.36)).toFixed(4)});
    vec4 hx = hvHex(cp);
    vec2 ha = abs(hx.xy);
    float hd = max(dot(ha, vec2(.5, .8660254)), ha.x);          // 0 at the centre, .5 at the wall
    float wall = smoothstep(.37, .45, hd);
    vec2 hid = vec2(mod(hx.z, ${CELLS}.), hx.w);
    float id = hvHash(hid * 7.3 + 3.), id2 = hvHash(hid * 3.1 + 11.);
    float zone = y + .07 * hvNoise(vObj.xy * 11.) - .035;
    // Stores, sealed, at the top; but what a fresh break tears open is uncapped and running.
    float capped = step(id, .9 * smoothstep(.06, .14, zone) * (1. - .8 * fresh0));
    float empty = (1. - capped) * step(.3 + .6 * smoothstep(-.13, -.02, zone), id2);
    float pollen = (1. - capped) * (1. - empty) * step(.86, id);
    float honey = (1. - capped) * (1. - empty) * (1. - pollen);
    float dome = 1. - hd * hd * 4.;
    vec3 cell = capped * vec3(.78,.60,.30) * (.8 + .3 * id2)
      + empty * vec3(.09,.045,.016) * (.2 + hd * 1.9)
      + pollen * mix(vec3(.85,.38,.04), vec3(.95,.78,.1), id2) * (.6 + .4 * dome)
      + honey * mix(vec3(.42,.14,.005), vec3(.9,.46,.03), dome);
    vec3 wax = mix(vec3(.42,.24,.05), vec3(.8,.58,.2), hvNoise(cp * .6));
    vec3 comb = mix(cell, wax, wall) * shade;
    col = mix(col, comb, gash);
    hvH = mix(hvH, wall * .006 + capped * dome * .003 - empty * (1. - wall) * .004, gash);
    hvRough = mix(hvRough, mix(capped * .55 + empty * .9 + pollen * .8 + honey * .08, .5, wall), gash);
    hvWet = mix(hvWet, honey * (1. - wall) * .7, gash);
    hvEmit = gash * honey * (1. - wall) * vec3(.9,.38,.02) * .14;

    // ---- new wax, laid over a break by the bees: pale, lumpy, with the ghost of cells in it ----
    float lump = hvNoise(cp * 1.7) * .6 + hvNoise(cp * 4.3) * .4;
    vec3 fresh = mix(vec3(.66,.5,.22), vec3(.97,.88,.6), lump) * (1. - .25 * wall);
    col = mix(col, fresh, waxed);
    hvH = mix(hvH, lump * .006 + wall * .002, waxed);
    hvRough = mix(hvRough, .5, waxed);
    hvWet *= 1. - waxed;
    hvEmit *= 1. - waxed;

    // ---- the flight hole, its rim worn dark by ten thousand feet ----
    float ed = length(vec2((th - ${HOLE_TH.toFixed(5)}) / .17, (y - ${HOLE_Y.toFixed(3)}) / .045));
    col *= mix(1., .4, smoothstep(2.3, 1., ed));
    col = mix(col, vec3(.015,.008,.004), smoothstep(1., .75, ed));
    hvRough = mix(hvRough, 1., smoothstep(1., .75, ed));

    diffuseColor.rgb = col;
  }
`;

export default {
  id: 'beehive',
  label: 'Beehive',
  order: 8,
  create({ feel, half, scene, shake, cue, renderer, quality: tier, reducedMotion: startCalm }) {
    Object.assign(feel, {
      mass: 1.2, grabResponse: 1.05, posFreq: 2.05, posDamp: 0.6, rotFreq: 1.5, rotDamp: 0.62,
      restitution: 0.12, wallFriction: 0.95, jellyFreq: 21, jellyDamp: 0.7, stretch: 0.008,
      squash: 0.14, maxStrain: 0.06,
    });
    const random = Math.random;
    const V = THREE.Vector3;
    // The whole colony is simulated; how many of them are drawn follows the live quality tier.
    const DRAWN = [320, 600, 950];
    const COUNT = startCalm ? 180 : DRAWN[tier];

    // ---- the hive ----
    const hive = hiveSim(random, { radius: hiveRadius, point: hivePoint });
    const uWound = { value: Array.from({ length: WOUNDS }, () => new THREE.Vector4()) };
    const uWoundS = { value: Array.from({ length: WOUNDS }, () => new THREE.Vector4()) };
    const geometry = hiveGeometry();
    const material = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWound = uWound;
      shader.uniforms.uWoundS = uWoundS;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'attribute vec2 aSurf;\nvarying vec2 vSurf;\nvarying vec3 vObj;\n' + woundLib + '\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;\nvObj = position;\n' + hiveVertex);
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', hiveHead + '\nvoid main() {')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + hiveColor)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = hvRough;')
        // Where the shell has been knocked in, the smooth normals of the whole skep no longer apply: take the facet's.
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), hvFlat));\nnormal = hvBump(-vViewPosition, normal, hvH);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hvEmit;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hvWet;');
    };
    const shellMesh = new THREE.Mesh(geometry, material);
    shellMesh.frustumCulled = false;
    const object = new THREE.Group();
    object.add(shellMesh);

    // The hull is the skep's own profile, spun about its axis.
    const RING = 22, ringY = new Float32Array(RING), ringR = new Float32Array(RING);
    for (let k = 0; k < RING; k++) {
      ringY[k] = HIVE_BOTTOM + (HIVE_TOP - HIVE_BOTTOM) * (0.5 - 0.5 * Math.cos((Math.PI * k) / (RING - 1)));
      ringR[k] = hiveRadius(ringY[k]) + COIL_R * 0.3;
    }
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const flat = Math.hypot(direction.x, direction.z);
      let best = -Infinity, at = 0;
      for (let k = 0; k < RING; k++) {
        const value = direction.y * ringY[k] + flat * ringR[k];
        if (value > best) { best = value; at = k; }
      }
      const s = flat > 1e-9 ? ringR[at] / flat : 0;
      local.set(direction.x * s, ringY[at], direction.z * s);
    };

    // ---- honey: what runs over the straw (rides the hive) and what hangs from it (in the room) ----
    const honeyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0.74, 0.31, 0.02), roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
      emissive: new THREE.Color(0.5, 0.17, 0.01), emissiveIntensity: 0.28, envMapIntensity: 1.5,
    });
    const ribCount = RUNNERS * TRAIL * RIB;
    const ribPos = new THREE.BufferAttribute(new Float32Array(ribCount * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const ribNrm = new THREE.BufferAttribute(new Float32Array(ribCount * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const ribGeo = new THREE.BufferGeometry();
    {
      const index: number[] = [];
      for (let i = 0; i < RUNNERS; i++) for (let j = 0; j < TRAIL - 1; j++) for (let c = 0; c < RIB - 1; c++) {
        const a = (i * TRAIL + j) * RIB + c, b = a + RIB;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
      ribGeo.setAttribute('position', ribPos);
      ribGeo.setAttribute('normal', ribNrm);
      ribGeo.setIndex(index);
    }
    const ribbons = new THREE.Mesh(ribGeo, honeyMat);
    ribbons.frustumCulled = false;
    ribbons.material.side = THREE.DoubleSide;
    ribbons.raycast = () => {}; // the hive is what you take hold of
    object.add(ribbons);

    const tubeCount = STRANDS * RINGS * SIDES;
    const tubePos = new THREE.BufferAttribute(new Float32Array(tubeCount * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const tubeNrm = new THREE.BufferAttribute(new Float32Array(tubeCount * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const tubeGeo = new THREE.BufferGeometry();
    {
      const index: number[] = [];
      for (let k = 0; k < STRANDS; k++) for (let j = 0; j < RINGS - 1; j++) for (let c = 0; c < SIDES; c++) {
        const a = (k * RINGS + j) * SIDES + c, a1 = (k * RINGS + j) * SIDES + ((c + 1) % SIDES), b = a + SIDES, b1 = a1 + SIDES;
        index.push(a, a1, b, a1, b1, b);
      }
      tubeGeo.setAttribute('position', tubePos);
      tubeGeo.setAttribute('normal', tubeNrm);
      tubeGeo.setIndex(index);
    }
    const strands = new THREE.Mesh(tubeGeo, honeyMat);
    strands.frustumCulled = false;
    scene.add(strands);

    // ---- lumps of comb ----
    const chunkGeo = chunkGeometry();
    const chunkSeed = new THREE.InstancedBufferAttribute(new Float32Array(CHUNKS), 1).setUsage(THREE.DynamicDrawUsage);
    chunkGeo.setAttribute('iSeed', chunkSeed);
    const chunkMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute float iSeed;
        varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vW; varying float vSeed;
        void main(){
          vP = position; vL = normal; vSeed = iSeed;
          vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.);
          vW = world.xyz;
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP; varying vec3 vN; varying vec3 vL; varying vec3 vW; varying float vSeed;
        ${hexLib}
        void main(){
          vec3 n = normalize(vN), col; float gloss;
          if (abs(vL.y) > .6) {
            // A face: cells, some capped, some brimming, some robbed out.
            vec4 hx = hvHex(vP.xz * 4.6 + vSeed * 17.);
            vec2 ha = abs(hx.xy);
            float hd = max(dot(ha, vec2(.5, .8660254)), ha.x), wall = smoothstep(.36, .45, hd);
            float id = hvHash(hx.zw * 7.3 + vSeed * 31.), dome = 1. - hd * hd * 4.;
            float capped = step(id, .35), empty = (1. - capped) * step(.8, id);
            vec3 cell = capped * vec3(.8,.62,.32) * (.85 + .2 * dome)
              + empty * vec3(.12,.06,.02) * (.3 + hd * 1.8)
              + (1. - capped) * (1. - empty) * mix(vec3(.45,.15,.005), vec3(.95,.5,.04), dome);
            col = mix(cell, mix(vec3(.55,.34,.09), vec3(.88,.68,.28), hvNoise(vP.xz * 9.)), wall);
            gloss = (1. - capped) * (1. - empty) * (1. - wall);
          } else {
            // The torn edge: cell walls seen side on, and honey coming out of them.
            float tube = smoothstep(.3, .5, abs(fract(vP.y * 9. + .5 * floor((vP.x + vP.z) * 7.)) - .5));
            float run = smoothstep(.1, -.15, vP.y + .2 * hvNoise(vec2((vP.x - vP.z) * 9., vSeed * 9.)));
            col = mix(mix(vec3(.4,.22,.05), vec3(.85,.66,.3), tube), vec3(.85,.42,.03), run * .85);
            gloss = run;
          }
          vec3 view = normalize(cameraPosition - vW);
          col *= .34 + .78 * max(0., n.y * .55 + .45);
          col += vec3(1.,.9,.7) * pow(max(0., dot(n, normalize(view + vec3(.2, 1., .3)))), 40.) * (.15 + .75 * gloss);
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const chunks = new THREE.InstancedMesh(chunkGeo, chunkMat, CHUNKS);
    chunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    chunks.frustumCulled = false;
    chunks.count = 0;
    scene.add(chunks);
    const oozed = new Uint8Array(CHUNKS);

    // ---- the colony ----
    const sim = beeSim(COUNT, random);
    const uTime = { value: 0 };
    const beeGeo = beeGeometry(tier > 0);
    const beeMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime },
      vertexShader: /* glsl */ `
        attribute float aPart; attribute float iWing; attribute float iSeed;
        uniform float uTime;
        varying vec3 vP; varying vec3 vN; varying float vPart;
        void main(){
          vec3 p = position;
          if (aPart > .5) {
            // Folded back over the abdomen at rest; swung out and beating too fast to see in flight.
            float side = aPart > 1.5 ? -1. : 1.;
            vec3 root = vec3(side * .06, .13, .12);
            vec3 q = p - root;
            float a = -side * 1.2 * iWing, c = cos(a), s = sin(a);
            q = vec3(c*q.x + s*q.z, q.y, -s*q.x + c*q.z);
            a = side * iWing * (.25 + .95 * sin(uTime * 173. + iSeed * 50.)); c = cos(a); s = sin(a);
            q = vec3(c*q.x - s*q.y, s*q.x + c*q.y, q.z);
            p = root + q;
          }
          vP = position; vPart = aPart;
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP; varying vec3 vN; varying float vPart;
        void main(){
          vec3 col;
          if (vPart > .5) {
            // Wings: a screen-door film, so nothing needs sorting.
            if (fract(dot(floor(gl_FragCoord.xy), vec2(.5, .25)) + .25) < .5) discard;
            col = vec3(.78, .82, .86);
          } else {
            float band = smoothstep(.42, .58, fract(vP.z * 6.8 + .15));
            vec3 abdomen = mix(vec3(.05,.032,.02), vec3(.93,.58,.07), band);
            vec3 thorax = vec3(.5,.33,.1);
            vec3 head = vec3(.06,.045,.03);
            col = vP.z < -.03 ? abdomen : vP.z < .27 ? thorax : head;
            vec3 n = normalize(vN);
            col *= .32 + .78 * max(0., n.y * .55 + .45);
            col += vec3(.5) * pow(max(0., n.y), 12.) * (vP.z < -.03 ? .35 : .08);
          }
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const bees = new THREE.InstancedMesh(beeGeo, beeMat, COUNT);
    const iWing = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
    const seeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) seeds[i] = random();
    beeGeo.setAttribute('iWing', iWing);
    const iSeed = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
    beeGeo.setAttribute('iSeed', iSeed);
    bees.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    bees.frustumCulled = false;
    scene.add(bees);

    // ---- honey on the walls and the floor: it lands as a blob, runs down a wall, spreads on the floor ----
    const splatGeo = new THREE.PlaneGeometry(2, 2);
    const splatLook = new THREE.InstancedBufferAttribute(new Float32Array(SPLATS * 4), 4).setUsage(THREE.DynamicDrawUsage); // run, seed, drips?, fade
    splatGeo.setAttribute('iLook', splatLook);
    const splats = new THREE.InstancedMesh(splatGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 iLook; varying vec2 vUv; varying vec4 vLook;
        void main(){ vUv = position.xy; vLook = iLook; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vLook;
        float h(float n){ return fract(sin(n * 91.7 + vLook.y * 37.) * 43758.5453); }
        void main(){
          vec2 q = vUv - vec2(0., .42 * vLook.z);
          float a = atan(q.y, q.x), r = length(q);
          // Thrown at a wall it bursts ragged; on the floor it is a pool, and a pool is round.
          float burst = mix(.3, 1., vLook.z);
          float edge = .36 + burst * (.07 * sin(a * 3. + vLook.y * 9.) + .05 * sin(a * 7. + vLook.y * 23.) + .03 * sin(a * 13. + vLook.y * 5.));
          float thick = smoothstep(edge, edge - .2, r);
          float m = smoothstep(edge + .015, edge - .015, r);
          // Flung droplets round the main blob.
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            vec2 c = vec2(cos(h(fi) * 6.283), sin(h(fi) * 6.283)) * (.5 + .16 * h(fi + 9.));
            float d = length(q - c), rr = (.03 + .04 * h(fi + 4.)) * vLook.z;
            m = max(m, smoothstep(rr + .012, rr - .012, d) * vLook.z);
          }
          // And then it runs.
          for (int i = 0; i < 4; i++) {
            float fi = float(i);
            float x = (h(fi + 20.) - .5) * .55, len = vLook.x * vLook.z * (.35 + .95 * h(fi + 30.));
            float w = .035 + .02 * h(fi + 40.);
            float run = smoothstep(w + .012, w - .012, abs(q.x - x)) * step(-len, q.y) * step(q.y, 0.);
            float bead = smoothstep(w * 1.7 + .012, w * 1.7 - .012, length(q - vec2(x, -len)));
            float s = max(run, bead) * step(.02, len);
            m = max(m, s); thick = max(thick, s * .8);
          }
          vec3 col = mix(vec3(.98,.68,.16), vec3(.7,.3,.02), thick);
          col += vec3(1.) * smoothstep(.16, .0, length(q - vec2(-.1, .12))) * .5 * thick;
          // A rim of light where the pool's edge stands up off the floor.
          col += vec3(1.,.85,.5) * smoothstep(.05, .0, abs(r - edge + .03)) * .25 * (1. - vLook.z);
          gl_FragColor = vec4(col, m * vLook.w * mix(.72, .95, thick));
          #include <colorspace_fragment>
        }`,
    }), SPLATS);
    splats.frustumCulled = false;
    splats.count = 0;
    splats.renderOrder = 2;
    scene.add(splats);
    const splatPool = Array.from({ length: SPLATS }, () => ({
      age: 99, life: 18, m: new THREE.Matrix4(), seed: 0, runs: 0, ceiling: false, floor: false,
      at: new V(), tan: new V(), bin: new V(), nrm: new V(), size: 0, want: 0, next: 0, lift: 0,
    }));
    let splatNext = 0;

    // ---- flung honey, chips of comb and broken straw ----
    const bitPos = new THREE.BufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const bitLook = new THREE.BufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage); // size, kind + turn, alpha
    const bitGeo = new THREE.BufferGeometry();
    bitGeo.setAttribute('position', bitPos);
    bitGeo.setAttribute('aLook', bitLook);
    bitGeo.setDrawRange(0, 0);
    const uHeight = { value: 1 };
    const bits = new THREE.Points(bitGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute vec3 aLook; uniform float uHeight; varying vec2 vLook;
        void main(){
          vLook = aLook.yz;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = aLook.x * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vLook;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float d = dot(p, p), kind = floor(vLook.x), turn = fract(vLook.x) * 3.14159;
          vec3 col; float shape;
          if (kind < .5) {
            // Honey is a bright bead.
            col = mix(vec3(1.,.72,.18), vec3(.72,.3,.02), d) + vec3(1.) * smoothstep(.12, .0, length(p - vec2(-.3, -.3))) * .6;
            shape = 1. - smoothstep(.8, 1., d);
          } else if (kind < 1.5) {
            // A chip of comb is a dull pale flake.
            col = vec3(.93,.78,.44) * (.75 + .25 * p.y);
            shape = 1. - smoothstep(.55, .75, max(abs(p.x), abs(p.y) * 1.5));
          } else {
            // A broken straw: a thin stalk, turning as it falls.
            vec2 r = vec2(cos(turn) * p.x + sin(turn) * p.y, -sin(turn) * p.x + cos(turn) * p.y);
            col = mix(vec3(.5,.36,.15), vec3(.82,.68,.4), .5 + .5 * r.x);
            shape = (1. - smoothstep(.07, .13, abs(r.y))) * (1. - smoothstep(.8, .95, abs(r.x)));
          }
          gl_FragColor = vec4(col, shape * vLook.y);
          #include <colorspace_fragment>
        }`,
    }));
    bits.frustumCulled = false;
    bits.renderOrder = 3;
    scene.add(bits);
    const bitPool = Array.from({ length: BITS }, () => ({ p: new V(), v: new V(), age: 99, life: 0, size: 0, kind: 0, stuck: 0, turn: 0, pool: 0 }));
    let bitNext = 0;

    const tmp = new V(), tan = new V(), bin = new V(), nrm = new V(), side = new V(), lastVel = new V(), down = new V();
    const quat = new THREE.Quaternion(), mat = new THREE.Matrix4(), scale = new V(), spot = new V();
    const bufferSize = new THREE.Vector2();
    const trailP = new Float32Array(TRAIL * 3), trailN = new Float32Array(TRAIL * 3);
    let seeded = false, buzzIn = 0, crackCool = 0, splatCool = 0, weepIn = 2, calmNow = startCalm, fury = 0;

    function fling(at: THREE.Vector3, away: THREE.Vector3, n: number, kind: number, speed: number) {
      for (let i = 0; i < n; i++) {
        const b = bitPool[bitNext++ % BITS];
        b.age = 0; b.stuck = 0; b.kind = kind; b.pool = 0; b.turn = random();
        b.life = kind === 1 ? 3 + random() * 2 : kind ? 2.5 + random() * 2.5 : 4 + random() * 4;
        b.size = kind === 1 ? 0.016 + random() * 0.022 : kind ? 0.035 + random() * 0.05 : 0.009 + random() * 0.014;
        b.p.copy(at).addScaledVector(tmp.randomDirection(), 0.04 * random());
        b.v.copy(away).multiplyScalar(speed * (0.3 + random() * 0.6)).addScaledVector(tmp.randomDirection(), speed * (0.25 + random() * 0.5));
      }
    }
    function splat(point: THREE.Vector3, normal: THREE.Vector3, size: number, want = size, life = 18) {
      const s = splatPool[splatNext++ % SPLATS];
      const wallLike = Math.abs(normal.y) < 0.5;
      if (wallLike) { s.bin.set(0, 1, 0); s.tan.crossVectors(s.bin, normal).normalize(); }
      else { s.tan.set(1, 0, 0).applyAxisAngle(normal, random() * TAU); s.bin.crossVectors(normal, s.tan); }
      // Keep the whole decal, runs and all, on its own wall.
      s.at.copy(point);
      const room = Math.max(size, want);
      for (const ax of ['x', 'y', 'z'] as const) {
        if (Math.abs(normal[ax]) > 0.5) continue;
        s.at[ax] = THREE.MathUtils.clamp(s.at[ax], -half[ax] + room, half[ax] - room);
      }
      s.lift = 0.003 + 0.0004 * (splatNext % SPLATS);
      s.at.addScaledVector(normal, s.lift);
      s.nrm.copy(normal);
      s.age = 0; s.life = life; s.seed = random(); s.runs = wallLike ? 1 : 0; s.size = size; s.want = want;
      s.ceiling = normal.y < -0.5; s.floor = normal.y > 0.5; s.next = 0.5 + random();
      return s;
    }
    /** Honey reaches the floor: it joins a pool that is already there, or starts one. */
    function puddle(x: number, z: number, amount: number) {
      for (const s of splatPool) {
        if (!s.floor || s.age > s.life - 6 || Math.hypot(s.at.x - x, s.at.z - z) > 0.1 + s.want * 0.3) continue;
        s.want = Math.min(0.26, s.want + amount * 0.35);
        s.life = Math.max(s.life, s.age + 12);
        return s;
      }
      return splat(spot.set(x, -half.y, z), tmp.set(0, 1, 0), amount * 0.4, amount, 16);
    }

    return {
      object,
      color: new THREE.Color(0.55, 0.4, 0.18),
      shadow: 1,
      shadowSize: 0.88,
      fixedUpdate({ body }) { body.shapeSupport = support; },
      update({ dt, time, body, reducedMotion, quality }) {
        calmNow = reducedMotion;
        if (!seeded) { sim.settle(body.matrix); seeded = true; lastVel.copy(body.vel); }
        crackCool -= dt; splatCool -= dt;
        const jolt = tmp.subVectors(body.vel, lastVel).length() / Math.max(dt, 1e-3);

        // ---- what happened ----
        for (const hit of body.hits) {
          if (hit.speed < 0.45) continue;
          const force = Math.min(1, hit.speed / 4.2);
          sim.disturb(0.12 + force * 0.9, lastVel, body.matrix);
          shake(Math.min(0.7, hit.speed * 0.11));
          const few = reducedMotion ? 0.3 : quality ? 1 : 0.6;
          if (hit.speed > 1.3 && splatCool <= 0 && !reducedMotion) {
            splatCool = 0.25;
            splat(hit.point, hit.normal, 0.09 + 0.16 * force);
            fling(hit.point, hit.normal, Math.ceil(12 * few * force), 0, 0.6 + hit.speed * 0.3);
          }
          if (hit.speed > 1.6) {
            // The shell gives where it was struck: cracks, and then a hole onto the comb.
            const before = hive.wound.dmg.reduce((a, b) => a + b, 0);
            const k = hive.strike(hit.localPoint, force);
            const opened = hive.wound.dmg[k] > 0.45;
            spot.fromArray(hive.wound.at, k * 3).applyMatrix4(body.matrix).addScaledVector(hit.normal, 0.06);
            // Straw goes everywhere, along the wall more than off it.
            fling(spot, hit.normal, Math.ceil((6 + 16 * force) * few), 2, 0.9 + hit.speed * 0.35);
            if (opened && crackCool <= 0) {
              crackCool = 0.35;
              fling(spot, hit.normal, Math.ceil(12 * few), 1, 0.8 + hit.speed * 0.25);
              fling(spot, hit.normal, Math.ceil(9 * few), 0, 0.7 + hit.speed * 0.25);
              // Comb breaks out of it and goes skittering away across the room.
              const lumps = reducedMotion ? 1 : 1 + Math.floor(force * 2.6 * (quality ? 1 : 0.6) + random() * 0.8);
              for (let c = 0; c < lumps; c++) {
                tan.randomDirection();
                tan.addScaledVector(hit.normal, -tan.dot(hit.normal)).normalize();
                tmp.copy(hit.normal).multiplyScalar(0.7 + random() * 1.3).addScaledVector(tan, 0.6 + random() * (0.8 + hit.speed * 0.3));
                tmp.y += 0.8 + random();
                const i = hive.shed(bin.copy(spot).addScaledVector(tan, 0.08), tmp, 0.075 + 0.075 * random() * (0.5 + force));
                oozed[i] = 0;
              }
              cue?.('waxCrack', spot.x, 0.4 + 0.6 * force);
            } else if (hive.wound.dmg.reduce((a, b) => a + b, 0) > before + 0.05 && crackCool <= 0) {
              crackCool = 0.2;
              cue?.('waxCrack', spot.x, 0.25 + 0.3 * force);
            }
          }
        }
        // Being whipped about in the hand throws them off and winds them up too.
        if (!body.hits.length && jolt > 45) sim.disturb(Math.min(0.35, jolt / 400), lastVel, body.matrix);
        if (body.grabLocal) sim.state.anger = Math.min(1, sim.state.anger + dt * 0.05 * body.vel.length());
        lastVel.copy(body.vel);

        // ---- the fabric of the hive ----
        down.set(0, -1, 0).applyQuaternion(quat.copy(body.quat).invert());
        const peace = 1 - Math.min(1, sim.state.anger * 3);
        hive.step(Math.min(dt, 0.05), body.matrix, down, half, peace, jolt);
        const W = hive.wound;
        for (let k = 0; k < WOUNDS; k++) {
          uWound.value[k].set(W.at[k * 3], W.at[k * 3 + 1], W.at[k * 3 + 2], W.r[k]);
          uWoundS.value[k].set(W.dmg[k], W.wax[k], W.seed[k], W.th[k]);
          // A raw break is a way out for the bees; one being mended is where the menders gather.
          sim.setPort(k + 1, W.th[k], W.y[k], W.dmg[k] > 0 && W.wax[k] < 1 ? Math.max(0.05, W.dmg[k] * 1.7 * (1 - W.wax[k])) : 0);
        }
        // The old break in the front never quite stops weeping.
        if ((weepIn -= dt) <= 0) {
          weepIn = 2.5 + random() * 4;
          const th = TH0 + (random() - 0.5) * 0.9;
          hive.weep(th, Y0 - 0.19 * Math.sqrt(Math.max(0, 1 - ((th - TH0) / 0.65) ** 2)), 0.6 + 0.5 * random());
        }
        for (let d = 0; d < hive.drops.count; d++) {
          const o = d * 7, D = hive.drops.at, b = bitPool[bitNext++ % BITS];
          b.age = 0; b.stuck = 0; b.kind = 0; b.turn = 0; b.life = 5 + random() * 3; b.size = 0.018 * D[o + 6]; b.pool = D[o + 6];
          b.p.set(D[o], D[o + 1], D[o + 2]); b.v.set(D[o + 3], D[o + 4], D[o + 5]);
        }
        hive.drops.count = 0;

        // ---- the colony ----
        const steps = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), h = Math.min(dt, 0.05) / steps;
        for (let s = 0; s < steps; s++) sim.step(h, body.matrix, body.vel, half, calmNow);
        const { p, fwd, up, wing, mode } = sim;
        const shown = Math.min(COUNT, DRAWN[quality]);
        const m = bees.instanceMatrix.array as Float32Array, w = iWing.array as Float32Array, look = iSeed.array as Float32Array;
        let out = 0;
        // Only the ones that are out of the hive are drawn, so a low tier still has a hive crawling
        // with bees; it is the full swarm that gets thinned.
        for (let i = 0; i < COUNT && out < shown; i++) {
          if (mode[i] === INSIDE) continue;
          const k = i * 3, o = out * 16;
          let fx = fwd[k], fy = fwd[k + 1], fz = fwd[k + 2];
          let n = Math.hypot(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n;
          // right = up x forward, then a true up from those two.
          let rx = up[k + 1] * fz - up[k + 2] * fy, ry = up[k + 2] * fx - up[k] * fz, rz = up[k] * fy - up[k + 1] * fx;
          n = Math.hypot(rx, ry, rz);
          if (n < 1e-4) { rx = 1; ry = 0; rz = 0; n = 1; }
          rx /= n; ry /= n; rz /= n;
          const ux = fy * rz - fz * ry, uy = fz * rx - fx * rz, uz = fx * ry - fy * rx;
          const s = BEE * (0.82 + 0.36 * seeds[i]);
          m[o] = rx * s; m[o + 1] = ry * s; m[o + 2] = rz * s; m[o + 3] = 0;
          m[o + 4] = ux * s; m[o + 5] = uy * s; m[o + 6] = uz * s; m[o + 7] = 0;
          m[o + 8] = fx * s; m[o + 9] = fy * s; m[o + 10] = fz * s; m[o + 11] = 0;
          m[o + 12] = p[k]; m[o + 13] = p[k + 1]; m[o + 14] = p[k + 2]; m[o + 15] = 1;
          w[out] = wing[i]; look[out++] = seeds[i];
        }
        bees.count = out;
        bees.instanceMatrix.needsUpdate = iWing.needsUpdate = iSeed.needsUpdate = true;
        uTime.value = time;

        // The sound of them: a hum that is always there, and climbs to a whine as they get angrier,
        // as more of them take to the air and as they give chase. It sits where the swarm is.
        const air = sim.state.flying / COUNT, hunt = Math.min(1, sim.state.drift.length() / 2.5);
        const now = Math.min(1, 0.06 + 0.16 * air + 0.62 * sim.state.anger + 0.16 * hunt * air);
        fury += (now - fury) * (1 - Math.exp(-dt * (now > fury ? 14 : 2.2)));
        buzzIn -= dt;
        if (buzzIn <= 0) {
          buzzIn += 0.155; // half a clip: the swells of one and the next add up to a steady level
          if (buzzIn < 0) buzzIn = 0.155;
          cue?.('buzz', sim.state.centre.x, fury);
        }

        // ---- honey running over the straw (in the hive's own space) ----
        const R = hive.run, RP = ribPos.array as Float32Array, RN = ribNrm.array as Float32Array;
        for (let i = 0; i < RUNNERS; i++) {
          const base = i * TRAIL * RIB * 3;
          if (!R.on[i]) { RP.fill(0, base, base + TRAIL * RIB * 3); continue; }
          const len = R.len[i], o = i * TRAIL * 2, f = R.age[i] / R.life[i];
          const fade = Math.min(1, R.age[i] * 2.5) * (1 - ramp(0.7, 1, f)), fat = 0.0105 * (0.45 + 0.75 * Math.min(1.5, R.size[i] + 0.3 * (1 - R.wet[i])));
          for (let j = 0; j < TRAIL; j++) {
            const jj = Math.min(j, len - 1);
            hivePoint(R.trail[o + jj * 2], R.trail[o + jj * 2 + 1], 0.002, tmp, nrm);
            tmp.toArray(trailP, j * 3); nrm.toArray(trailN, j * 3);
          }
          for (let j = 0; j < TRAIL; j++) {
            const a = Math.max(0, j - 1) * 3, b = Math.min(TRAIL - 1, j + 1) * 3, c = j * 3;
            nrm.fromArray(trailN, c);
            tan.set(trailP[a] - trailP[b], trailP[a + 1] - trailP[b + 1], trailP[a + 2] - trailP[b + 2]);
            if (tan.lengthSq() < 1e-10) tan.set(0, 1, 0);
            side.crossVectors(nrm, tan);
            if (side.lengthSq() < 1e-10) side.set(-nrm.z, 0, nrm.x);
            side.normalize();
            // A fat bead at the head, thinning to the film it leaves behind.
            const prof = j >= len ? 0 : (j === 0 ? 0.6 : j === 1 ? 1 : 0.85 - 0.5 * ((j - 1) / (TRAIL - 2))) * fade;
            const wide = fat * prof, proud = 0.0035 + fat * 0.75 * prof;
            for (let c2 = 0; c2 < RIB; c2++) {
              const e = c2 - 1, at = base + (j * RIB + c2) * 3;
              RP[at] = trailP[c] + side.x * wide * e + nrm.x * (e ? 0 : proud);
              RP[at + 1] = trailP[c + 1] + side.y * wide * e + nrm.y * (e ? 0 : proud);
              RP[at + 2] = trailP[c + 2] + side.z * wide * e + nrm.z * (e ? 0 : proud);
              tmp.copy(nrm).addScaledVector(side, e * 1.1).normalize();
              RN[at] = tmp.x; RN[at + 1] = tmp.y; RN[at + 2] = tmp.z;
            }
          }
        }
        ribPos.needsUpdate = ribNrm.needsUpdate = true;

        // ---- honey hanging from it (in the room) ----
        const S = hive.strand, TP = tubePos.array as Float32Array, TN = tubeNrm.array as Float32Array;
        for (let k = 0; k < STRANDS; k++) {
          const base = k * RINGS * SIDES * 3, o = k * 3;
          if (!S.on[k] || Number.isNaN(S.top[o])) { TP.fill(0, base, base + RINGS * SIDES * 3); continue; }
          const len = S.len[k], bulb = 0.0095 * (0.75 + 0.5 * Math.min(1, S.mass[k])) * Math.min(1, 0.45 + len * 14);
          const long = len + bulb * 1.6;
          for (let j = 0; j < RINGS; j++) {
            const s = j / (RINGS - 1);
            const neck = 0.0022 + 0.0075 * (1 - s) ** 4 / (1 + len * 9);
            const swell = s > 0.55 ? Math.sin(Math.PI * Math.min(1, (s - 0.55) / 0.45) ** 0.8) : 0;
            const r = j === RINGS - 1 ? 0 : Math.max(neck, bulb * swell);
            const cx = S.top[o] + (S.tip[o] - S.top[o]) * s * s, cy = S.top[o + 1] - long * s, cz = S.top[o + 2] + (S.tip[o + 2] - S.top[o + 2]) * s * s;
            const tilt = s > 0.8 ? -(s - 0.8) * 5 : 0;
            for (let c = 0; c < SIDES; c++) {
              const a = (c / SIDES) * TAU, ca = Math.cos(a), sa = Math.sin(a), at = base + (j * SIDES + c) * 3;
              TP[at] = cx + ca * r; TP[at + 1] = cy; TP[at + 2] = cz + sa * r;
              const l = 1 / Math.hypot(1, tilt);
              TN[at] = ca * l; TN[at + 1] = tilt * l; TN[at + 2] = sa * l;
            }
          }
        }
        tubePos.needsUpdate = tubeNrm.needsUpdate = true;

        // ---- comb on the loose ----
        const C = hive.chunk;
        let n = 0;
        for (let i = 0; i < CHUNKS; i++) {
          if (!C.state[i]) continue;
          const left = C.life[i] - C.age[i], size = C.size[i] * Math.min(1, left / 1.5) * Math.min(1, 0.4 + C.age[i] * 8);
          quat.set(C.q[i * 4], C.q[i * 4 + 1], C.q[i * 4 + 2], C.q[i * 4 + 3]);
          chunks.setMatrixAt(n, mat.compose(spot.fromArray(C.p, i * 3), quat, scale.setScalar(size)));
          chunkSeed.setX(n++, C.seed[i]);
          if (C.thud[i]) {
            cue?.('drip', spot.x, Math.min(0.7, C.thud[i] * 0.14));
            if (!reducedMotion) fling(spot, bin.set(0, 1, 0), quality ? 4 : 2, 0, 0.5 + C.thud[i] * 0.15);
            C.thud[i] = 0;
          }
          if (C.state[i] === 2 && !oozed[i]) {
            // It lies where it stopped, and the honey comes out of it.
            oozed[i] = 1;
            const s = puddle(C.p[i * 3], C.p[i * 3 + 2], C.size[i] * 1.5 + 0.04);
            s.life = Math.max(s.life, s.age + left - 1);
          }
        }
        chunks.count = n;
        chunks.instanceMatrix.needsUpdate = chunkSeed.needsUpdate = true;

        // ---- honey on the walls and the floor ----
        n = 0;
        for (const s of splatPool) {
          if (s.age >= s.life) continue;
          s.age += dt;
          if (s.ceiling && s.age < 7 && (s.next -= dt) <= 0) {
            // What lands on the ceiling comes back down, a drop at a time.
            s.next = 0.7 + random() * 1.6;
            fling(s.at, bin.set(0, -1, 0), 1, 0, 0.05);
          }
          s.size += (s.want - s.size) * (1 - Math.exp(-dt * 0.5)); // a pool spreads slowly
          mat.makeBasis(tan.copy(s.tan).multiplyScalar(s.size), bin.copy(s.bin).multiplyScalar(s.size), s.nrm).setPosition(s.at);
          splats.setMatrixAt(n, mat);
          splatLook.setXYZW(n++, 1 - Math.exp(-s.age * 0.3), s.seed, s.runs, Math.min(1, s.age * 12) * (1 - THREE.MathUtils.smoothstep(s.age, s.life - 5, s.life)));
        }
        splats.count = n;
        splats.instanceMatrix.needsUpdate = splatLook.needsUpdate = true;

        // ---- flung honey, comb and straw ----
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const P = bitPos.array as Float32Array, L = bitLook.array as Float32Array;
        n = 0;
        for (const b of bitPool) {
          if (b.age >= b.life) continue;
          b.age += dt;
          if (!b.stuck) {
            b.v.y -= (b.kind === 1 ? 5.5 : b.kind ? 3.2 : 7.5) * dt;
            b.v.multiplyScalar(Math.exp(-dt * (b.kind === 1 ? 1.6 : b.kind ? 2.6 : 0.5)));
            b.p.addScaledVector(b.v, dt);
            if (b.kind === 2) b.turn += dt * (0.6 + b.v.length());
            for (const ax of ['x', 'y', 'z'] as const) {
              const lim = half[ax] - 0.006;
              if (Math.abs(b.p[ax]) < lim) continue;
              const way = Math.sign(b.p[ax]);
              b.p[ax] = way * lim;
              if (b.kind && !(ax === 'y' && way < 0)) { b.v[ax] *= -0.3; continue; } // comb and straw bounce off walls, lie on the floor
              if (!b.kind && ax === 'z' && way > 0) { b.v.z *= -0.2; continue; } // nothing sticks to the glass
              b.stuck = ax === 'y' ? 1 : 2;
              if (b.kind === 0 && ax === 'y' && way < 0) {
                if (b.v.y < -1.5) cue?.('drip', b.p.x, Math.min(0.5, -b.v.y * 0.08));
                // A real drop, off a strand: it makes a pool, or feeds one.
                if (b.pool) { puddle(b.p.x, b.p.z, 0.06 + 0.03 * b.pool); b.life = b.age + 0.4; }
              }
              b.v.set(0, 0, 0);
            }
          } else if (b.stuck === 2) b.p.y = Math.max(-half.y + 0.006, b.p.y - 0.035 * dt); // honey creeps down a wall
          const f = b.age / b.life;
          P[n * 3] = b.p.x; P[n * 3 + 1] = b.p.y; P[n * 3 + 2] = b.p.z;
          L[n * 3] = b.size * (b.stuck && !b.kind ? 1.5 : 1);
          L[n * 3 + 1] = b.kind + Math.min(0.999, b.turn - Math.floor(b.turn));
          L[n * 3 + 2] = 1 - THREE.MathUtils.smoothstep(f, 0.7, 1);
          n++;
        }
        bitGeo.setDrawRange(0, n);
        bitPos.needsUpdate = bitLook.needsUpdate = true;
      },
      resize() {
        for (const s of splatPool) s.age = 99;
        for (const b of bitPool) b.age = 99;
        hive.clearRoom();
        splats.count = 0;
        chunks.count = 0;
        bitGeo.setDrawRange(0, 0);
      },
      dispose() {
        bees.removeFromParent();
        splats.removeFromParent();
        bits.removeFromParent();
        strands.removeFromParent();
        chunks.removeFromParent();
        geometry.dispose();
        material.dispose();
        honeyMat.dispose();
        ribGeo.dispose();
        tubeGeo.dispose();
        chunkGeo.dispose();
        chunkMat.dispose();
        chunks.dispose();
        beeGeo.dispose();
        beeMat.dispose();
        bees.dispose();
        splatGeo.dispose();
        (splats.material as THREE.Material).dispose();
        splats.dispose();
        bitGeo.dispose();
        (bits.material as THREE.Material).dispose();
      },
    };
  },
} satisfies SkinDef;
