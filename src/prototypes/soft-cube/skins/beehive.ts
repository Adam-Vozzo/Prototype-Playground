// A beehive: a coiled straw skep with its front broken open onto the comb, and the colony that
// lives on it (beeSim.ts). Everything is made here, in code.
//
// The bees are the material. They walk the straw and a few forage round it; knock the hive and
// the walkers are thrown off with the speed it had, the swarm boils out after it and some go for
// the glass. Hard knocks split comb, fling honey and leave it running down the walls.
import * as THREE from 'three';
import { beeSim, HIVE_BOTTOM, HIVE_TOP, hiveRadius } from './beeSim';
import type { SkinDef } from './types';

const TAU = Math.PI * 2;
const COIL = 0.082, COIL_R = 0.02; // one turn of straw rope, and how proud it stands
const TH0 = Math.PI / 2, Y0 = 0.03; // the break in the front (toward the glass)
const THE = TH0 + 1.2, YE = -0.27; // the flight hole
const BEE = 0.05;
const SPLATS = 16, BITS = 180;

const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ragged = (th: number, y: number) => Math.sin(7 * th + 3) + 0.6 * Math.sin(13 * th - y * 31) + 0.5 * Math.sin(y * 47 + th * 5);
const gashDistance = (th: number, y: number) => Math.hypot((th - TH0) / 0.65, (y - Y0) / 0.21) + ragged(th, y) * 0.06;

/** The straw shell: local position for an angle and height. The same shapes are redrawn, sharper, in the shader. */
function shell(th: number, y: number, out: THREE.Vector3) {
  const base = hiveRadius(y);
  const body = ramp(0, 0.13, base); // detail fades out at the crown and under the skirt
  const f = (((y - HIVE_BOTTOM) / COIL + th / TAU) % 1 + 1) % 1;
  const rope = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
  let r = base + body * (COIL_R * (rope - 0.7) + 0.012 * Math.sin(3 * th + y * 7) + 0.008 * Math.sin(5 * th - y * 13 + 1));
  r -= body * 0.07 * ramp(1.02, 0.84, gashDistance(th, y));
  r -= 0.05 * ramp(1, 0.6, Math.hypot((th - THE) / 0.17, (y - YE) / 0.045));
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
function beeGeometry() {
  const pos: number[] = [], nrm: number[] = [], part: number[] = [], index: number[] = [];
  function blob(cz: number, rx: number, ry: number, rz: number, seg: number, rings: number, tail = 0) {
    const start = pos.length / 3;
    for (let j = 0; j <= rings; j++) {
      const lat = (j / rings) * Math.PI, sz = Math.cos(lat), sr = Math.sin(lat);
      const pinch = 1 - tail * Math.max(0, -sz) ** 2; // the abdomen comes to a point
      for (let i = 0; i <= seg; i++) {
        const lon = (i / seg) * TAU, x = Math.cos(lon) * sr * pinch, y = Math.sin(lon) * sr * pinch;
        pos.push(x * rx, y * ry, cz + sz * rz);
        const n = new THREE.Vector3(x / rx, y / ry, sz / rz).normalize();
        nrm.push(n.x, n.y, n.z);
        part.push(0);
        if (i < seg && j < rings) {
          const a = start + j * (seg + 1) + i;
          index.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
        }
      }
    }
  }
  blob(-0.2, 0.17, 0.16, 0.31, 7, 5, 0.55);
  blob(0.13, 0.165, 0.17, 0.17, 7, 4);
  blob(0.36, 0.125, 0.115, 0.1, 6, 3);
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

const hiveHead = /* glsl */ `
  varying vec2 vSurf; varying vec3 vObj;
  uniform float uOoze;
  float hvH, hvRough, hvWet; vec3 hvEmit;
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

    // ---- straw rope, coiled, stitched to the turn below with split cane ----
    float cph = (y + .45) / ${COIL.toFixed(3)} + th / 6.2831853;
    float f = fract(cph), ci = floor(cph);
    float rope = sqrt(max(0., 1. - (2.*f - 1.) * (2.*f - 1.)));
    float strand = hvNoise(vec2(th*13. + ci*7., f*34. + ci*3.)) * .55 + hvNoise(vec2(th*55. + ci, f*70.)) * .45;
    float bind = smoothstep(.74, .9, sin(th*44. + ci*2.4 + f*1.7)) * smoothstep(.05, .4, rope);
    vec3 col = mix(vec3(.15,.085,.028), vec3(.60,.41,.16), strand);
    col = mix(col, vec3(.66,.5,.27) * (.75 + .35*strand), bind * .8);
    col *= mix(.12, 1., pow(rope, .9));                          // dirt packed into the grooves
    col *= mix(.45, 1.08, hvNoise(vec2(th*3., y*6.)));            // weather
    col = mix(col, vec3(.2,.11,.035), smoothstep(.55, .9, hvNoise(vec2(th*9. + 4., y*17.))) * .6); // propolis and soot
    col = mix(col, col * vec3(.5,.42,.3), smoothstep(-.25, -.45, y) * .7); // damp skirt
    hvH = strand * .0035 + bind * .003;
    hvRough = .9 - bind * .2;
    hvWet = 0.;
    hvEmit = vec3(0.);

    // ---- the torn edge: broken straw ends, wax and propolis ----
    vec3 torn = mix(vec3(.16,.09,.04), vec3(.78,.62,.34), hvNoise(vec2(th*130., y*210.)));
    col = mix(col, torn, lip * .85);
    hvH += lip * hvNoise(vec2(th*90., y*150.)) * .006;

    // ---- comb ----
    vec2 cp = vObj.xy / .027;
    vec4 hx = hvHex(cp);
    vec2 ha = abs(hx.xy);
    float hd = max(dot(ha, vec2(.5, .8660254)), ha.x);          // 0 at the centre, .5 at the wall
    float wall = smoothstep(.37, .45, hd);
    float id = hvHash(hx.zw * 7.3 + 3.), id2 = hvHash(hx.zw * 3.1 + 11.);
    float zone = y + .07 * hvNoise(vObj.xy * 11.) - .035;
    float capped = step(id, .9 * smoothstep(.06, .14, zone));    // stores, sealed, at the top
    float empty = (1. - capped) * step(.3 + .6 * smoothstep(-.13, -.02, zone), id2);
    float pollen = (1. - capped) * (1. - empty) * step(.86, id);
    float honey = (1. - capped) * (1. - empty) * (1. - pollen);
    float dome = 1. - hd * hd * 4.;
    vec3 cell = capped * vec3(.78,.60,.30) * (.8 + .3 * id2)
      + empty * vec3(.11,.055,.02) * (.25 + hd * 1.9)
      + pollen * mix(vec3(.85,.38,.04), vec3(.95,.78,.1), id2) * (.6 + .4 * dome)
      + honey * mix(vec3(.42,.14,.005), vec3(.9,.46,.03), dome);
    vec3 wax = mix(vec3(.5,.3,.07), vec3(.86,.64,.24), hvNoise(cp * .6));
    vec3 comb = mix(cell, wax, wall);
    comb *= mix(.5, 1., smoothstep(.95, .55, gd));              // the shell shades its own inside
    col = mix(col, comb, gash);
    hvH = mix(hvH, wall * .006 + capped * dome * .003 - empty * (1. - wall) * .004, gash);
    hvRough = mix(hvRough, mix(capped * .55 + empty * .9 + pollen * .8 + honey * .08, .5, wall), gash);
    hvWet = gash * honey * (1. - wall) * .7;
    hvEmit = gash * honey * (1. - wall) * vec3(.9,.38,.02) * .14;

    // ---- honey running out of the break and down the straw ----
    float dcol = th * 26., dr = hvHash(vec2(floor(dcol), 4.)), dx = fract(dcol) - .5;
    float under = smoothstep(.62, .46, abs(th - ${TH0.toFixed(5)}));
    float len = max(0., dr - .2) * (.16 + .5 * uOoze) * under;
    float yTop = ${Y0.toFixed(3)} - .2 * sqrt(max(0., 1. - pow((th - ${TH0.toFixed(5)}) / .65, 2.)));
    float along = (yTop - y) / max(len, 1e-4);
    float run = step(0., along) * step(along, 1.) * smoothstep(.3, .14, abs(dx) / mix(1., .55, clamp(along, 0., 1.)));
    float bead = smoothstep(.4, .28, length(vec2(dx, (y - (yTop - len)) / .0155))) * step(.004, len);
    float drip = max(run, bead) * (1. - gash);
    col = mix(col, mix(vec3(.72,.32,.02), vec3(1.,.66,.1), 1. - abs(dx) * 2.), drip * .92);
    hvH += drip * .005 * (1. - abs(dx) * 2.);
    hvRough = mix(hvRough, .08, drip);
    hvWet = max(hvWet, drip);
    hvEmit += drip * vec3(.9,.42,.03) * .16;

    // ---- the flight hole, its rim worn dark by ten thousand feet ----
    float ed = length(vec2((th - ${THE.toFixed(5)}) / .17, (y - ${YE.toFixed(3)}) / .045));
    col *= mix(1., .45, smoothstep(1.9, 1., ed));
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
    const COUNT = startCalm ? 70 : [90, 150, 210][tier];

    // ---- the hive ----
    const uOoze = { value: 0.25 };
    const geometry = hiveGeometry();
    const material = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uOoze = uOoze;
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'attribute vec2 aSurf;\nvarying vec2 vSurf;\nvarying vec3 vObj;\nvoid main() {')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;\nvObj = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', hiveHead + '\nvoid main() {')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + hiveColor)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = hvRough;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = hvBump(-vViewPosition, normal, hvH);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hvEmit;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hvWet;');
    };
    const object = new THREE.Mesh(geometry, material);
    object.frustumCulled = false;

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

    // ---- the colony ----
    const sim = beeSim(COUNT, random);
    const uTime = { value: 0 };
    const beeGeo = beeGeometry();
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
    beeGeo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    bees.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    bees.frustumCulled = false;
    scene.add(bees);

    // ---- honey on the walls: it lands as a blob and then runs ----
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
          float edge = .36 + .07 * sin(a * 3. + vLook.y * 9.) + .05 * sin(a * 7. + vLook.y * 23.) + .03 * sin(a * 13. + vLook.y * 5.);
          float thick = smoothstep(edge, edge - .2, r);
          float m = smoothstep(edge + .015, edge - .015, r);
          // Flung droplets round the main blob.
          for (int i = 0; i < 5; i++) {
            float fi = float(i);
            vec2 c = vec2(cos(h(fi) * 6.283), sin(h(fi) * 6.283)) * (.5 + .16 * h(fi + 9.));
            float d = length(q - c), rr = .03 + .04 * h(fi + 4.);
            m = max(m, smoothstep(rr + .012, rr - .012, d));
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
          gl_FragColor = vec4(col, m * vLook.w * mix(.72, .95, thick));
          #include <colorspace_fragment>
        }`,
    }), SPLATS);
    splats.frustumCulled = false;
    splats.count = 0;
    splats.renderOrder = 2;
    scene.add(splats);
    const splatPool = Array.from({ length: SPLATS }, () => ({ age: 99, m: new THREE.Matrix4(), seed: 0, runs: 0, ceiling: false, at: new V(), next: 0 }));
    let splatNext = 0;

    // ---- flung honey and chips of comb ----
    const bitPos = new THREE.BufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const bitLook = new THREE.BufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage); // size, kind, alpha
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
          float d = dot(p, p);
          // Honey is a bright bead; a chip of comb is a dull pale flake.
          vec3 honey = mix(vec3(1.,.72,.18), vec3(.72,.3,.02), d) + vec3(1.) * smoothstep(.12, .0, length(p - vec2(-.3, -.3))) * .6;
          vec3 wax = vec3(.93,.78,.44) * (.75 + .25 * p.y);
          float shape = vLook.x < .5 ? 1. - smoothstep(.8, 1., d) : 1. - smoothstep(.55, .75, max(abs(p.x), abs(p.y) * 1.5));
          gl_FragColor = vec4(vLook.x < .5 ? honey : wax, shape * vLook.y);
          #include <colorspace_fragment>
        }`,
    }));
    bits.frustumCulled = false;
    bits.renderOrder = 3;
    scene.add(bits);
    const bitPool = Array.from({ length: BITS }, () => ({ p: new V(), v: new V(), age: 99, life: 0, size: 0, kind: 0, stuck: 0 }));
    let bitNext = 0;

    const tmp = new V(), tan = new V(), bin = new V(), lastVel = new V(), gash = new V();
    const bufferSize = new THREE.Vector2();
    let seeded = false, buzzIn = 0, crackCool = 0, splatCool = 0, calmNow = startCalm;

    function fling(at: THREE.Vector3, away: THREE.Vector3, n: number, kind: number, speed: number) {
      for (let i = 0; i < n; i++) {
        const b = bitPool[bitNext++ % BITS];
        b.age = 0; b.stuck = 0; b.kind = kind;
        b.life = kind ? 3 + random() * 2 : 4 + random() * 4;
        b.size = kind ? 0.016 + random() * 0.022 : 0.009 + random() * 0.014;
        b.p.copy(at).addScaledVector(tmp.randomDirection(), 0.04 * random());
        b.v.copy(away).multiplyScalar(speed * (0.3 + random() * 0.6)).addScaledVector(tmp.randomDirection(), speed * (0.25 + random() * 0.5));
      }
    }
    function splat(point: THREE.Vector3, normal: THREE.Vector3, size: number) {
      const s = splatPool[splatNext++ % SPLATS];
      const wallLike = Math.abs(normal.y) < 0.5;
      if (wallLike) { bin.set(0, 1, 0); tan.crossVectors(bin, normal).normalize(); }
      else { tan.set(1, 0, 0).applyAxisAngle(normal, random() * TAU); bin.crossVectors(normal, tan); }
      // Keep the whole decal, runs and all, on its own wall.
      tmp.copy(point);
      for (const ax of ['x', 'y', 'z'] as const) {
        if (Math.abs(normal[ax]) > 0.5) continue;
        tmp[ax] = THREE.MathUtils.clamp(tmp[ax], -half[ax] + size, half[ax] - size);
      }
      tmp.addScaledVector(normal, 0.003 + 0.0004 * (splatNext % SPLATS));
      s.m.makeBasis(tan.multiplyScalar(size), bin.multiplyScalar(size), normal).setPosition(tmp);
      s.age = 0; s.seed = random(); s.runs = wallLike ? 1 : 0;
      s.ceiling = normal.y < -0.5; s.at.copy(tmp); s.next = 0.5 + random();
    }

    return {
      object,
      color: new THREE.Color(0.62, 0.45, 0.2),
      shadow: 1,
      shadowSize: 0.88,
      fixedUpdate({ body }) { body.shapeSupport = support; },
      update({ dt, time, body, reducedMotion, quality }) {
        calmNow = reducedMotion;
        if (!seeded) { sim.settle(body.matrix); seeded = true; lastVel.copy(body.vel); }
        crackCool -= dt; splatCool -= dt;
        gash.set(0, Y0, hiveRadius(Y0) - 0.04).applyMatrix4(body.matrix);

        // ---- what happened ----
        for (const hit of body.hits) {
          if (hit.speed < 0.45) continue;
          const force = Math.min(1, hit.speed / 4.2);
          sim.disturb(0.12 + force * 0.9, lastVel, body.matrix);
          shake(Math.min(0.55, hit.speed * 0.09));
          uOoze.value = Math.min(1, uOoze.value + force * 0.45);
          if (reducedMotion) continue;
          if (hit.speed > 1.3 && splatCool <= 0) {
            splatCool = 0.25;
            splat(hit.point, hit.normal, 0.09 + 0.16 * force);
            fling(hit.point, hit.normal, Math.ceil((quality ? 12 : 6) * force), 0, 0.6 + hit.speed * 0.3);
          }
          if (hit.speed > 2.4 && crackCool <= 0) {
            crackCool = 0.6;
            // Comb breaks out of the open front.
            fling(gash, tmp.set(0, 0.3, 1).applyQuaternion(body.quat), quality ? 14 : 7, 1, 0.8 + hit.speed * 0.25);
            fling(gash, hit.normal, quality ? 10 : 5, 0, 0.7 + hit.speed * 0.25);
            cue?.('waxCrack', gash.x, 0.4 + 0.6 * force);
          }
        }
        // Being whipped about in the hand throws them off and winds them up too.
        const jerk = tmp.subVectors(body.vel, lastVel).length() / Math.max(dt, 1e-3);
        if (!body.hits.length && jerk > 45) sim.disturb(Math.min(0.35, jerk / 400), lastVel, body.matrix);
        if (body.grabLocal) sim.state.anger = Math.min(1, sim.state.anger + dt * 0.05 * body.vel.length());
        lastVel.copy(body.vel);
        uOoze.value += (0.25 - uOoze.value) * (1 - Math.exp(-dt * 0.12));

        // ---- the colony ----
        const steps = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), h = Math.min(dt, 0.05) / steps;
        for (let s = 0; s < steps; s++) sim.step(h, body.matrix, body.vel, half, calmNow);
        const { p, fwd, up, wing } = sim;
        const m = bees.instanceMatrix.array as Float32Array, w = iWing.array as Float32Array;
        for (let i = 0; i < COUNT; i++) {
          const k = i * 3, o = i * 16;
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
          w[i] = wing[i];
        }
        bees.instanceMatrix.needsUpdate = iWing.needsUpdate = true;
        uTime.value = time;

        // The sound of them: a drone that is always there, and climbs when they are angry.
        buzzIn -= dt;
        if (buzzIn <= 0) {
          buzzIn = 0.15;
          const air = sim.state.flying / COUNT;
          cue?.('buzz', sim.state.centre.x, Math.min(1, 0.05 + 0.25 * air + 0.7 * sim.state.anger));
        }

        // ---- honey on the walls ----
        let n = 0;
        for (const s of splatPool) {
          if (s.age >= 18) continue;
          s.age += dt;
          if (s.ceiling && s.age < 7 && (s.next -= dt) <= 0) {
            // What lands on the ceiling comes back down, a drop at a time.
            s.next = 0.7 + random() * 1.6;
            fling(s.at, tmp.set(0, -1, 0), 1, 0, 0.05);
          }
          splats.setMatrixAt(n, s.m);
          splatLook.setXYZW(n++, 1 - Math.exp(-s.age * 0.3), s.seed, s.runs, Math.min(1, s.age * 12) * (1 - THREE.MathUtils.smoothstep(s.age, 13, 18)));
        }
        splats.count = n;
        splats.instanceMatrix.needsUpdate = splatLook.needsUpdate = true;

        // ---- flung honey and comb ----
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const P = bitPos.array as Float32Array, L = bitLook.array as Float32Array;
        n = 0;
        for (const b of bitPool) {
          if (b.age >= b.life) continue;
          b.age += dt;
          if (!b.stuck) {
            b.v.y -= (b.kind ? 5.5 : 7.5) * dt;
            b.v.multiplyScalar(Math.exp(-dt * (b.kind ? 1.6 : 0.5)));
            b.p.addScaledVector(b.v, dt);
            for (const ax of ['x', 'y', 'z'] as const) {
              const lim = half[ax] - 0.006;
              if (Math.abs(b.p[ax]) < lim) continue;
              const side = Math.sign(b.p[ax]);
              b.p[ax] = side * lim;
              if (b.kind && !(ax === 'y' && side < 0)) { b.v[ax] *= -0.3; continue; } // comb bounces off walls, lies on the floor
              if (!b.kind && ax === 'z' && side > 0) { b.v.z *= -0.2; continue; } // nothing sticks to the glass
              b.stuck = ax === 'y' ? 1 : 2;
              if (b.kind === 0 && ax === 'y' && side < 0 && b.v.y < -1.5) cue?.('drip', b.p.x, Math.min(0.5, -b.v.y * 0.08));
              b.v.set(0, 0, 0);
            }
          } else if (b.stuck === 2) b.p.y = Math.max(-half.y + 0.006, b.p.y - 0.035 * dt); // honey creeps down a wall
          const f = b.age / b.life;
          P[n * 3] = b.p.x; P[n * 3 + 1] = b.p.y; P[n * 3 + 2] = b.p.z;
          L[n * 3] = b.size * (b.stuck && !b.kind ? 1.5 : 1);
          L[n * 3 + 1] = b.kind;
          L[n * 3 + 2] = 1 - THREE.MathUtils.smoothstep(f, 0.7, 1);
          n++;
        }
        bitGeo.setDrawRange(0, n);
        bitPos.needsUpdate = bitLook.needsUpdate = true;
      },
      resize() {
        for (const s of splatPool) s.age = 99;
        for (const b of bitPool) b.age = 99;
        splats.count = 0;
        bitGeo.setDrawRange(0, 0);
      },
      dispose() {
        bees.removeFromParent();
        splats.removeFromParent();
        bits.removeFromParent();
        geometry.dispose();
        material.dispose();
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
