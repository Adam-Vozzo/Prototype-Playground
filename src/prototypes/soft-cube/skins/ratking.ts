// A rat king: ten gutter rats knotted together by their tails.
//
// The cube's body is the knot. Every rat is a rag doll (ratSim.ts) hung from it by its tail:
// awake they strain apart and scrabble at the air, a slam knocks them limp and they dangle and
// pile up until they come round. Fur is drawn as shells over a skinned body; what comes off them
// is hair, gutter water, fleas and worse, and every wall they hit keeps a greasy smear.
import * as THREE from 'three';
import { knotGeometry, L, ratGeometry } from './ratMesh';
import { CHEST, HEAD, HIP, KNOT, NODES, RATS, ratSim, TAIL } from './ratSim';
import type { SkinDef } from './types';

const HULL = 0.34; // the knot and the haunches packed round it: what the body collides with
const SHELLS = [7, 11, 15];
const FUR = 0.02; // length of the longest fur, room units
const SUB = 4;
const CONTROL = TAIL + 1; // knot core, tail nodes 0..4, rump
const RINGS = (CONTROL - 1) * SUB + 1;
const SIDES = 6;
const BITS = 260;
const SMEARS = 18;

const noise = /* glsl */ `
  float h1(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031,.103,.0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+1.), f.x), f.y), f.z);
  }
  // A white room with one panel in the ceiling.
  vec3 roomLight(vec3 N, vec3 V, vec3 albedo, float gloss, float spec){
    vec3 Ld = normalize(vec3(-.22, 1., .38));
    float wrap = max((dot(N, Ld) + .4) / 1.4, 0.);
    vec3 amb = mix(vec3(.2,.195,.19), vec3(.5,.49,.48), .5 + .5*N.y);
    vec3 c = albedo * (amb + wrap * .92);
    c += spec * pow(max(dot(N, normalize(Ld + V)), 0.), gloss);
    return c;
  }
`;

const ratVertex = /* glsl */ `
  attribute vec4 aLeg;
  attribute vec4 aPart;
  attribute vec3 iH;
  attribute vec3 iC;
  attribute vec3 iD;
  attribute vec3 iUp;
  attribute vec4 iLegs;
  attribute vec4 iMisc; // seed, size, awake, breath phase
  uniform float uShell;
  uniform float uTime;
  varying vec3 vBase;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vPart;
  varying vec3 vMisc;
  const float L = ${L.toFixed(4)};
  void main(){
    float u = position.x, y = position.y, z = position.z;
    vec3 n = normal;
    float s = iMisc.y;
    if (aLeg.z > .5) {
      float a = aLeg.z < 1.5 ? iLegs.x : aLeg.z < 2.5 ? iLegs.y : aLeg.z < 3.5 ? iLegs.z : iLegs.w;
      float c = cos(a), sn = sin(a);
      vec2 d = vec2((u - aLeg.x) * L, y - aLeg.y);
      d = vec2(c*d.x - sn*d.y, sn*d.x + c*d.y);
      u = aLeg.x + d.x / L;
      y = aLeg.y + d.y;
      n.xy = vec2(c*n.x - sn*n.y, sn*n.x + c*n.y);
    }
    // Squeezed short, a rat goes fat; and its sides pump fast.
    float len = length(iD - iC) + length(iC - iH);
    float fat = clamp(sqrt(L * s / max(len, 1e-4)), .9, 1.3);
    float belly = smoothstep(-.3, .2, u) * (1. - smoothstep(.45, .8, u));
    float breath = 1. + .04 * belly * iMisc.z * sin(uTime * 9. + iMisc.w);
    y *= fat * breath;
    z *= fat * breath;
    // The snout never stops working.
    float snout = smoothstep(1.15, 1.45, u) * iMisc.z;
    y += snout * .004 * sin(uTime * 23. + iMisc.w * 3.);
    float uc = clamp(u, 0., 1.);
    vec3 c0 = iH * (2.*(uc-.5)*(uc-1.)) - iC * (4.*uc*(uc-1.)) + iD * (2.*uc*(uc-.5));
    vec3 T = normalize(iH * (4.*uc-3.) - iC * (8.*uc-4.) + iD * (4.*uc-1.));
    c0 += T * (u - uc) * L * s;
    vec3 S = normalize(cross(T, iUp));
    vec3 N = cross(S, T);
    vec3 world = c0 + (N * y + S * z) * s;
    vec3 wn = normalize(T * n.x + N * n.y + S * n.z);
    #ifdef SHELL
      // Fur lies back toward the tail and hangs with its own weight.
      float fur = aPart.x * ${FUR.toFixed(4)} * s;
      vec3 lay = normalize(wn - T * .85 + vec3(0., -.4, 0.));
      world += mix(wn, lay, uShell * .8) * fur * uShell;
    #endif
    vBase = vec3(position.x * L, position.yz);
    vN = wn;
    vWorld = world;
    vPart = aPart.xy;
    vMisc = iMisc.xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }
`;

const ratFragment = /* glsl */ `
  uniform float uShell;
  varying vec3 vBase;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vPart;
  varying vec3 vMisc;
  ${noise}
  void main(){
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorld);
    float seed = vMisc.x;
    float mat = vPart.y;
    vec3 col;
    if (mat < .5) {
      // ---- fur ----
      float th = atan(vBase.z, vBase.y + .004);
      vec2 q = vec2(vBase.x * 105. + seed * 31., th / 6.2831853 * 190.);
      q.x += 9. * h1(vec2(floor(q.y), seed * 50.));
      vec2 cell = floor(q), f = fract(q) - .5;
      float r = h1(cell + seed * 17.);
      float clump = n3(vBase * vec3(22., 34., 34.) + seed * 3.);       // matted, greasy tufts
      float patchy = n3(vBase * vec3(11., 15., 15.) + seed * 9.1);
      float mange = smoothstep(.6, .74, patchy) * smoothstep(.45, .8, fract(seed * 7.3)); // some are half bald
      float wet = smoothstep(.42, .25, clump);
      float len = (.4 + .6 * r) * mix(.5, 1., clump) * (1. - .92 * mange) * max(vPart.x, .001);
      float t = 0.;
      #ifdef SHELL
        if (vPart.x < .02) discard;
        float reach = uShell * vPart.x;
        if (reach > len) discard;
        t = reach / len;
        if (abs(f.y) > .5 * (1. - .6 * t) || abs(f.x) > .5 * (1. - .3 * t)) discard;
      #endif
      // Coats: sewer brown, dirty grey, near black.
      float pick = fract(seed * 3.7);
      vec3 coat = pick < .45 ? vec3(.15, .11, .078) : pick < .75 ? vec3(.135, .125, .115) : vec3(.055, .048, .044);
      float back = smoothstep(-.035, .03, vBase.y);
      coat = mix(vec3(.25, .225, .195), coat, .25 + .75 * back);              // paler, yellowed belly
      coat *= .7 + .6 * n3(vBase * 60. + seed);                            // ingrained dirt
      vec3 root = coat * .55, tip = coat * 1.3 + vec3(.022, .016, .006);     // agouti: banded hairs
      col = mix(root, tip, t * t) * (.88 + .24 * r);
      col = mix(col, col * vec3(.42, .4, .38), wet);
      #ifdef SHELL
        col *= .6 + .4 * t;                                               // fur shadows itself
      #else
        vec3 scab = mix(vec3(.47, .31, .29), vec3(.2, .09, .07), smoothstep(.55, .8, n3(vBase * 140. + seed)));
        col = mix(col, scab, mange);
      #endif
      float rim = pow(1. - max(dot(N, V), 0.), 2.5);
      col = roomLight(N, V, col, 14., .05 + .22 * wet) + rim * .09 * tip * (1. - wet);
    } else if (mat < 1.5) {
      // ---- bare skin: ears, feet, nose ----
      float grime = n3(vBase * 150. + seed * 5.);
      col = mix(vec3(.55, .39, .36), vec3(.27, .19, .16), smoothstep(.35, .8, grime));
      col *= .75 + .25 * smoothstep(.18, .3, vBase.x);                      // dirtier feet than face
      float thin = 1. - abs(dot(N, V));
      col = roomLight(N, V, col, 30., .12) + vec3(.2, .05, .04) * thin * .5; // light through an ear
    } else if (mat < 2.5) {
      // ---- eye ----
      vec3 R = reflect(-V, N);
      col = vec3(.008) + vec3(.85) * smoothstep(.72, .93, R.y) * .7 + roomLight(N, V, vec3(0.), 140., 1.6);
    } else if (mat < 3.5) {
      col = roomLight(N, V, vec3(.72, .5, .16), 40., .25);
    } else {
      col = vec3(.62, .6, .55);
    }
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const tailVertex = /* glsl */ `
  attribute vec3 color;
  attribute float aAlong;
  attribute float aKind;
  varying vec3 vColor;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vObj;
  varying vec2 vData;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.);
    vWorld = w.xyz;
    vObj = position;
    vN = normalize(mat3(modelMatrix) * normal);
    vColor = color;
    vData = vec2(aAlong, aKind);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const tailFragment = /* glsl */ `
  varying vec3 vColor;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec3 vObj;
  varying vec2 vData;
  ${noise}
  void main(){
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 col = vColor;
    float spec = .04, gloss = 12.;
    if (vData.y < .5) {
      // Scaly rings, bristles of dirt, a greasy shine.
      float ring = sin(vData.x * 1150.);
      col *= .7 + .3 * smoothstep(-.5, .5, ring);
      float filth = n3(vObj * 70. + vData.x * 9.);
      col = mix(col, vec3(.1, .075, .06), smoothstep(.45, .85, filth) * .8);
      spec = .22 * (1. - filth);
      gloss = 26.;
    } else {
      col *= .65 + .5 * n3(vObj * 160.);
    }
    col = roomLight(N, V, col, gloss, spec);
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export default {
  id: 'ratking',
  label: 'Rat King',
  order: 6,
  create({ feel, half, scene, shake, cue, quality: startQuality, renderer }) {
    Object.assign(feel, {
      mass: 2.3, grabResponse: 1.25, posFreq: 2.0, posDamp: 0.55, rotFreq: 1.1, rotDamp: 0.5,
      restitution: 0.1, wallFriction: 1.1, jellyFreq: 20, jellyDamp: 0.8, stretch: 0.004,
      squash: 0.12, maxStrain: 0.06,
    });
    const random = Math.random;
    const sim = ratSim(random);
    let seeded = false, simTime = random() * 20, calm = false;

    // ---- the knot ----
    const tailMaterial = new THREE.ShaderMaterial({ vertexShader: tailVertex, fragmentShader: tailFragment });
    const knotGeo = knotGeometry(KNOT, random);
    const object = new THREE.Mesh(knotGeo, tailMaterial);
    object.frustumCulled = false;

    // ---- the rats ----
    const { geometry: ratGeo, furIndices } = ratGeometry();
    const instanced = (index: THREE.BufferAttribute) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setIndex(index);
      for (const name of ['position', 'normal', 'aLeg', 'aPart']) g.setAttribute(name, ratGeo.attributes[name]);
      g.instanceCount = RATS;
      return g;
    };
    const allIndex = ratGeo.index!;
    const bodyGeo = instanced(allIndex);
    const furGeo = instanced(new THREE.BufferAttribute((allIndex.array as Uint16Array | Uint32Array).slice(0, furIndices), 1));
    const attr = (name: string, size: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(RATS * size), size).setUsage(THREE.DynamicDrawUsage);
      bodyGeo.setAttribute(name, a);
      furGeo.setAttribute(name, a);
      return a;
    };
    const iH = attr('iH', 3), iC = attr('iC', 3), iD = attr('iD', 3), iUp = attr('iUp', 3);
    const iLegs = attr('iLegs', 4), iMisc = attr('iMisc', 4);
    const seeds = Array.from({ length: RATS }, () => random());
    const uTime = { value: 0 };
    const ratMaterial = (shell: number) => new THREE.ShaderMaterial({
      vertexShader: ratVertex, fragmentShader: ratFragment, side: THREE.DoubleSide,
      defines: shell >= 0 ? { SHELL: 1 } : {},
      uniforms: { uShell: { value: Math.max(0, shell) }, uTime },
    });
    const bodyMaterial = ratMaterial(-1);
    const bodies = new THREE.Mesh(bodyGeo, bodyMaterial);
    bodies.frustumCulled = false;
    scene.add(bodies);
    const maxShells = SHELLS[2];
    const shells = Array.from({ length: maxShells }, () => {
      const m = new THREE.Mesh(furGeo, ratMaterial(0));
      m.frustumCulled = false;
      scene.add(m);
      return m;
    });
    let shellCount = -1;
    const setShells = (n: number) => {
      if (n === shellCount) return;
      shellCount = n;
      shells.forEach((m, i) => {
        m.visible = i < n;
        (m.material as THREE.ShaderMaterial).uniforms.uShell.value = (i + 1) / n;
      });
    };
    setShells(SHELLS[startQuality]);

    // ---- tails: one tube each, from inside the knot to the rump ----
    const tailVerts = RATS * RINGS * SIDES;
    const tailPos = new THREE.BufferAttribute(new Float32Array(tailVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const tailNormal = new THREE.BufferAttribute(new Float32Array(tailVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const tailAlong = new THREE.BufferAttribute(new Float32Array(tailVerts), 1).setUsage(THREE.DynamicDrawUsage);
    const tailColor = new Float32Array(tailVerts * 3);
    const tailIndex: number[] = [];
    for (let r = 0; r < RATS; r++) {
      const shade = 0.78 + random() * 0.38;
      for (let i = 0; i < RINGS * SIDES; i++) tailColor.set([0.5 * shade, 0.365 * shade, 0.33 * shade], (r * RINGS * SIDES + i) * 3);
      for (let i = 0; i < RINGS - 1; i++) {
        for (let j = 0; j < SIDES; j++) {
          const a = (r * RINGS + i) * SIDES + j, b = (r * RINGS + i) * SIDES + ((j + 1) % SIDES);
          tailIndex.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      }
    }
    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setIndex(tailIndex);
    tailGeo.setAttribute('position', tailPos);
    tailGeo.setAttribute('normal', tailNormal);
    tailGeo.setAttribute('color', new THREE.BufferAttribute(tailColor, 3));
    tailGeo.setAttribute('aAlong', tailAlong);
    tailGeo.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(tailVerts), 1));
    const tails = new THREE.Mesh(tailGeo, tailMaterial);
    tails.frustumCulled = false;
    scene.add(tails);

    // ---- what they leave on the room ----
    const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float iFade;
        varying vec2 vUv; varying float vFade;
        void main(){ vUv = position.xy; vFade = iFade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vFade;
        void main(){
          float d = dot(vUv, vUv);
          gl_FragColor = vec4(.05, .04, .035, vFade * (1. - smoothstep(.05, 1., d)));
          #include <colorspace_fragment>
        }`,
    }), RATS);
    const blobFade = new THREE.InstancedBufferAttribute(new Float32Array(RATS), 1).setUsage(THREE.DynamicDrawUsage);
    blobs.geometry.setAttribute('iFade', blobFade);
    blobs.frustumCulled = false;
    blobs.renderOrder = 1;
    scene.add(blobs);

    const smears = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec2 iSmear; // fade, seed
        varying vec2 vUv; varying vec2 vSmear;
        void main(){ vUv = position.xy; vSmear = iSmear; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec2 vSmear;
        ${noise}
        void main(){
          // A greasy body print dragged along the wall: dense where it landed, streaked where it slid.
          vec2 p = vUv;
          float streak = n3(vec3(p.x * 1.6, p.y * 8., vSmear.y * 40.));
          float blot = n3(vec3(p * 5., vSmear.y * 13.));
          float body = 1. - smoothstep(.15, 1., length(p * vec2(1., 1.25)) + .45 * (blot - .5));
          float a = body * (.35 + .65 * streak) * smoothstep(-1., -.2, p.x);
          float hair = smoothstep(.93, .97, n3(vec3(p.x * 6., p.y * 70., vSmear.y * 7.))) * body;
          vec3 c = mix(vec3(.2, .15, .1), vec3(.07, .05, .04), blot);
          gl_FragColor = vec4(c, vSmear.x * clamp(a * .7 + hair * .4, 0., 1.));
          #include <colorspace_fragment>
        }`,
    }), SMEARS);
    const smearData = new THREE.InstancedBufferAttribute(new Float32Array(SMEARS * 2), 2).setUsage(THREE.DynamicDrawUsage);
    smears.geometry.setAttribute('iSmear', smearData);
    smears.frustumCulled = false;
    smears.count = 0;
    scene.add(smears);
    const smearPool = Array.from({ length: SMEARS }, () => ({ age: 99, life: 0, m: new THREE.Matrix4(), seed: 0 }));
    let smearNext = 0;

    // Hair, gutter water, fleas, droppings.
    const bitPos = new THREE.BufferAttribute(new Float32Array(BITS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const bitLook = new THREE.BufferAttribute(new Float32Array(BITS * 4), 4).setUsage(THREE.DynamicDrawUsage); // rgb, alpha
    const bitSize = new THREE.BufferAttribute(new Float32Array(BITS), 1).setUsage(THREE.DynamicDrawUsage);
    const bitGeo = new THREE.BufferGeometry();
    bitGeo.setAttribute('position', bitPos);
    bitGeo.setAttribute('aLook', bitLook);
    bitGeo.setAttribute('aSize', bitSize);
    const uHeight = { value: 1 };
    const bits = new THREE.Points(bitGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute vec4 aLook; attribute float aSize; uniform float uHeight; varying vec4 vLook;
        void main(){
          vLook = aLook;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(1., aSize * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vLook;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float a = 1. - smoothstep(.55, 1., dot(p, p));
          gl_FragColor = vec4(vLook.rgb, vLook.a * a);
          #include <colorspace_fragment>
        }`,
    }));
    bits.frustumCulled = false;
    scene.add(bits);
    const TUFT = 0, DROP = 1, FLEA = 2, PELLET = 3;
    const pool = Array.from({ length: BITS }, () => ({
      kind: TUFT, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 99, life: 0, size: 0, hops: 0, sway: 0, rest: false,
    }));
    let bitNext = 0;
    const V = THREE.Vector3;
    const tmp = new V(), tmp2 = new V(), tan = new V(), nor = new V(), bin = new V(), prev = new V();
    const o = new THREE.Object3D();
    function emit(kind: number, at: THREE.Vector3, vel: THREE.Vector3, spread: number) {
      const b = pool[bitNext++ % BITS];
      b.kind = kind;
      b.age = 0;
      b.rest = false;
      b.p.copy(at);
      b.v.copy(vel).addScaledVector(tmp2.randomDirection(), spread * (0.3 + random()));
      b.sway = random() * 6.28;
      b.hops = kind === FLEA ? 2 + Math.floor(random() * 4) : 0;
      b.life = kind === TUFT ? 1.3 + random() * 1.6 : kind === DROP ? 2 : kind === FLEA ? 3 + random() * 2 : 8 + random() * 3;
      b.size = kind === TUFT ? 0.011 + random() * 0.014 : kind === DROP ? 0.006 + random() * 0.006 : kind === FLEA ? 0.0055 : 0.011 + random() * 0.005;
    }

    const legs = new Float32Array(RATS * 4);
    const gait = new Float32Array(RATS);
    for (let r = 0; r < RATS; r++) gait[r] = random() * 6.28;
    const ctrl = Array.from({ length: CONTROL }, () => new V());
    const centre = Array.from({ length: RINGS }, () => new V());
    let squeakIn = 2 + random() * 3;
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const n = direction.length() || 1;
      local.copy(direction).multiplyScalar(HULL / n);
    };
    const pullV = new V();
    const bufferSize = new THREE.Vector2();

    function seed(body: { pos: THREE.Vector3; quat: THREE.Quaternion }) {
      sim.reset(body.pos, body.quat);
      seeded = true;
    }

    function writeTails(body: { pos: THREE.Vector3; quat: THREE.Quaternion }) {
      const { p, scale } = sim;
      const P = tailPos.array as Float32Array, Nn = tailNormal.array as Float32Array, A = tailAlong.array as Float32Array;
      for (let r = 0; r < RATS; r++) {
        const s = scale[r], base = r * NODES * 3;
        ctrl[0].copy(sim.dirs[r]).applyQuaternion(body.quat).multiplyScalar(KNOT * 0.15).add(body.pos);
        for (let k = 0; k < TAIL - 1; k++) ctrl[k + 1].fromArray(p, base + k * 3);
        // The rump, where the drawn body ends: straight back along the spine from the hip.
        const h = base + HIP * 3, c = base + CHEST * 3, d = base + HEAD * 3;
        tan.set(-3 * p[h] + 4 * p[c] - p[d], -3 * p[h + 1] + 4 * p[c + 1] - p[d + 1], -3 * p[h + 2] + 4 * p[c + 2] - p[d + 2]).normalize();
        ctrl[CONTROL - 1].fromArray(p, h).addScaledVector(tan, -0.096 * s)
          .addScaledVector(tmp.fromArray(sim.up, r * 3), 0.012 * s);
        let n = 0;
        for (let i = 0; i < CONTROL - 1; i++) {
          const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(CONTROL - 1, i + 2)];
          const steps = i === CONTROL - 2 ? SUB + 1 : SUB;
          for (let j = 0; j < steps; j++) {
            const t = j / SUB, t2 = t * t, t3 = t2 * t;
            centre[n++].set(
              0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3),
              0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3),
              0.5 * (2 * p1.z + (p2.z - p0.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (3 * p1.z - p0.z - 3 * p2.z + p3.z) * t3),
            );
          }
        }
        nor.set(0.31, 0.83, 0.46);
        let along = 0;
        for (let i = 0; i < RINGS; i++) {
          tan.subVectors(centre[Math.min(RINGS - 1, i + 1)], centre[Math.max(0, i - 1)]).normalize();
          nor.addScaledVector(tan, -nor.dot(tan));
          if (nor.lengthSq() < 1e-6) nor.set(tan.y, tan.z, tan.x).addScaledVector(tan, -nor.dot(tan));
          nor.normalize();
          bin.crossVectors(tan, nor);
          if (i) along += centre[i].distanceTo(centre[i - 1]);
          const a = i / (RINGS - 1);
          const rad = s * (0.0072 + 0.0098 * Math.pow(a, 0.75));
          for (let j = 0; j < SIDES; j++) {
            const t = (j / SIDES) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
            const v = ((r * RINGS + i) * SIDES + j) * 3;
            const nx = nor.x * cs + bin.x * sn, ny = nor.y * cs + bin.y * sn, nz = nor.z * cs + bin.z * sn;
            P[v] = centre[i].x + nx * rad; P[v + 1] = centre[i].y + ny * rad; P[v + 2] = centre[i].z + nz * rad;
            Nn[v] = nx; Nn[v + 1] = ny; Nn[v + 2] = nz;
            A[v / 3] = along + r;
          }
        }
      }
      tailPos.needsUpdate = tailNormal.needsUpdate = tailAlong.needsUpdate = true;
    }

    function strike(e: (typeof sim.events)[number], quality: number, still: boolean) {
      const power = Math.min(1, e.speed / 5);
      cue?.('ratThump', e.point.x, 0.25 + 0.75 * power);
      if (e.speed > 1.7 || random() < 0.35) cue?.('squeak', e.point.x, 0.35 + 0.65 * power);
      if (e.front) return;
      shake(Math.min(0.4, e.speed * 0.05));
      if (still) return;
      const scaleN = 0.55 + quality * 0.25;
      tmp.copy(e.point).addScaledVector(e.normal, 0.03);
      prev.copy(e.normal).multiplyScalar(0.4 + e.speed * 0.2).addScaledVector(e.slide, 0.25);
      for (let i = Math.ceil((2 + e.speed * 2.2) * scaleN); i > 0; i--) emit(TUFT, tmp, prev, 0.5 + e.speed * 0.18);
      prev.copy(e.normal).multiplyScalar(0.8 + e.speed * 0.35).addScaledVector(e.slide, 0.5);
      for (let i = Math.ceil(e.speed * 1.6 * scaleN); i > 0; i--) emit(DROP, tmp, prev, 0.9 + e.speed * 0.3);
      if (e.speed > 2.2) for (let i = 1 + Math.floor(random() * 3); i > 0; i--) emit(FLEA, tmp, prev, 1.2);
      if (e.speed > 3 && random() < 0.5) emit(PELLET, tmp, prev.multiplyScalar(0.4), 0.3);
      if (e.speed > 1.4) {
        // The print: long axis along the slide, or down the wall where it will drag.
        const s = smearPool[smearNext++ % SMEARS];
        tan.copy(e.slide);
        if (tan.lengthSq() < 0.3) tan.set(0, -1, 0).addScaledVector(e.normal, e.normal.y).add(tmp2.randomDirection().multiplyScalar(0.3));
        tan.addScaledVector(e.normal, -tan.dot(e.normal)).normalize();
        if (tan.lengthSq() < 0.5) tan.set(1, 0, 0);
        bin.crossVectors(e.normal, tan);
        const long = 0.1 + 0.04 * e.speed + Math.min(0.16, e.slide.length() * 0.04), wide = 0.085 + 0.016 * e.speed;
        s.m.makeBasis(tmp2.copy(tan).multiplyScalar(long), bin.multiplyScalar(wide), e.normal)
          .setPosition(tmp.copy(e.point).addScaledVector(e.normal, 0.002 + 0.0004 * (smearNext % SMEARS)).addScaledVector(tan, long * 0.45));
        s.age = 0;
        s.life = 14 + random() * 8;
        s.seed = random();
      }
    }

    return {
      object,
      color: new THREE.Color(0.3, 0.25, 0.21),
      shadow: 0.7,
      shadowSize: HULL / 0.45,
      fixedUpdate({ dt, body }) {
        body.shapeSupport = support;
        if (!seeded) seed(body);
        simTime += dt;
        sim.step(dt, body.pos, body.quat, simTime, half, calm);
        // Taut tails and lunging rats drag the knot about.
        pullV.copy(sim.pull).clampLength(0, 0.16);
        body.vel.add(pullV);
        sim.pull.set(0, 0, 0);
        if (sim.state.lunged >= 0 && random() < 0.45) cue?.('squeak', sim.p[(sim.state.lunged * NODES + HEAD) * 3], 0.22);
      },
      update({ dt, time, body, quality, reducedMotion }) {
        if (!seeded) seed(body);
        calm = reducedMotion;
        uTime.value = time;
        setShells(SHELLS[quality]);
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;

        // The knot itself hit the wall: everything on it feels it.
        for (const hit of body.hits) {
          if (hit.speed < 0.8) continue;
          sim.jolt(Math.min(1, hit.speed / 4.5));
          shake(Math.min(0.7, hit.speed * 0.12));
        }
        for (let i = 0; i < sim.state.eventCount; i++) strike(sim.events[i], quality, reducedMotion);
        sim.state.eventCount = 0;

        // An uneasy quiet: one of them is always complaining.
        squeakIn -= dt;
        if (squeakIn <= 0) {
          squeakIn = 1.6 + random() * 4.5;
          const r = Math.floor(random() * RATS);
          if (sim.alive[r] > 0.6) cue?.('squeak', sim.p[(r * NODES + HEAD) * 3], 0.12 + random() * 0.14);
        }

        // ---- pose the rats ----
        const { p, q, up, scale, alive } = sim;
        for (let r = 0; r < RATS; r++) {
          const base = r * NODES * 3, h = base + HIP * 3, c = base + CHEST * 3, d = base + HEAD * 3;
          iH.setXYZ(r, p[h], p[h + 1], p[h + 2]);
          iC.setXYZ(r, p[c], p[c + 1], p[c + 2]);
          iD.setXYZ(r, p[d], p[d + 1], p[d + 2]);
          iUp.setXYZ(r, up[r * 3], up[r * 3 + 1], up[r * 3 + 2]);
          const live = reducedMotion ? alive[r] * 0.35 : alive[r];
          iMisc.setXYZW(r, seeds[r], scale[r], live, seeds[r] * 40);
          // Awake, the legs run on nothing. Stunned, they trail behind whatever the body does.
          tan.set(p[d] - p[h], p[d + 1] - p[h + 1], p[d + 2] - p[h + 2]).normalize();
          const along = ((p[c] - q[c]) * tan.x + (p[c + 1] - q[c + 1]) * tan.y + (p[c + 2] - q[c + 2]) * tan.z) * 120;
          const drag = THREE.MathUtils.clamp(-along * 0.4, -1.1, 1.1);
          gait[r] += dt * (11 + 5 * seeds[r]) * live;
          const blend = 1 - Math.exp(-dt * 22);
          for (let k = 0; k < 4; k++) {
            const stride = Math.sin(gait[r] + (k === 0 || k === 3 ? 0 : Math.PI) + (k > 1 ? 0.8 : 0)) * (k > 1 ? 0.6 : 0.8);
            const limp = drag + (k > 1 ? -0.45 : 0.35);
            const target = limp + (stride - limp) * live;
            legs[r * 4 + k] += (target - legs[r * 4 + k]) * blend;
          }
          iLegs.setXYZW(r, legs[r * 4], legs[r * 4 + 1], legs[r * 4 + 2], legs[r * 4 + 3]);
          // A soft shadow on the floor under each one.
          const height = p[c + 1] + half.y;
          o.position.set(p[c], 0.003 - half.y, p[c + 2]);
          o.rotation.set(-Math.PI / 2, 0, Math.atan2(tan.z, tan.x));
          o.scale.set(scale[r] * (0.17 + height * 0.1), scale[r] * (0.1 + height * 0.1), 1);
          o.updateMatrix();
          blobs.setMatrixAt(r, o.matrix);
          blobFade.setX(r, 0.5 * Math.exp(-height * 2.4));
        }
        for (const a of [iH, iC, iD, iUp, iLegs, iMisc, blobFade]) a.needsUpdate = true;
        blobs.instanceMatrix.needsUpdate = true;
        writeTails(body);

        // ---- smears dry and fade ----
        let n = 0;
        for (const s of smearPool) {
          if (s.age >= s.life) continue;
          s.age += dt;
          smears.setMatrixAt(n, s.m);
          smearData.setXY(n++, Math.min(1, s.age * 12) * (1 - THREE.MathUtils.smoothstep(s.age, s.life - 5, s.life)), s.seed);
        }
        smears.count = n;
        smears.instanceMatrix.needsUpdate = smearData.needsUpdate = true;

        // ---- everything that came off them ----
        const P = bitPos.array as Float32Array, Lk = bitLook.array as Float32Array, Sz = bitSize.array as Float32Array;
        let live = 0;
        const floor = -half.y;
        for (const b of pool) {
          if (b.age >= b.life) continue;
          b.age += dt;
          if (!b.rest) {
            if (b.kind === TUFT) {
              // Hair has no weight: it stalls in the air, then sinks, swaying.
              b.v.multiplyScalar(Math.exp(-dt * 3.2));
              b.v.y -= 0.9 * dt;
              b.v.x += Math.sin(b.age * 3 + b.sway) * 0.35 * dt;
              b.v.z += Math.cos(b.age * 2.3 + b.sway) * 0.35 * dt;
            } else b.v.y -= 9.4 * dt;
            b.p.addScaledVector(b.v, dt);
            for (const a of ['x', 'z'] as const) {
              const lim = half[a] - 0.006;
              if (Math.abs(b.p[a]) < lim) continue;
              b.p[a] = Math.sign(b.p[a]) * lim;
              if (b.kind === DROP) b.age = b.life;
              b.v[a] *= -0.3;
            }
            if (b.p.y > half.y - 0.006) { b.p.y = half.y - 0.006; b.v.y *= -0.2; }
            if (b.p.y < floor + 0.005) {
              b.p.y = floor + 0.005;
              if (b.kind === FLEA && b.hops-- > 0) {
                b.v.set((random() - 0.5) * 1.3, 1.1 + random() * 1.3, (random() - 0.5) * 1.3);
              } else if (b.kind === PELLET && Math.abs(b.v.y) > 0.9) {
                b.v.y *= -0.3; b.v.x *= 0.5; b.v.z *= 0.5;
              } else if (b.kind === DROP) b.age = b.life;
              else { b.rest = true; b.v.set(0, 0, 0); }
            }
          }
          if (live >= BITS) continue;
          const fade = 1 - THREE.MathUtils.smoothstep(b.age, b.life - (b.kind === TUFT ? 0.8 : 1.4), b.life);
          P[live * 3] = b.p.x; P[live * 3 + 1] = b.p.y; P[live * 3 + 2] = b.p.z;
          const k = live * 4;
          if (b.kind === TUFT) { Lk[k] = 0.3; Lk[k + 1] = 0.25; Lk[k + 2] = 0.21; Lk[k + 3] = 0.75 * fade; }
          else if (b.kind === DROP) { Lk[k] = 0.15; Lk[k + 1] = 0.12; Lk[k + 2] = 0.09; Lk[k + 3] = 0.9 * fade; }
          else if (b.kind === FLEA) { Lk[k] = 0.02; Lk[k + 1] = 0.015; Lk[k + 2] = 0.01; Lk[k + 3] = fade; }
          else { Lk[k] = 0.09; Lk[k + 1] = 0.06; Lk[k + 2] = 0.04; Lk[k + 3] = fade; }
          Sz[live++] = b.size;
        }
        bitGeo.setDrawRange(0, live);
        bitPos.needsUpdate = bitLook.needsUpdate = bitSize.needsUpdate = true;
      },
      resize() {
        for (const s of smearPool) s.age = 99;
        for (const b of pool) b.age = 99;
        smears.count = 0;
        bitGeo.setDrawRange(0, 0);
      },
      dispose() {
        for (const m of [bodies, tails, blobs, smears, bits, ...shells]) m.removeFromParent();
        for (const g of [knotGeo, ratGeo, bodyGeo, furGeo, tailGeo, blobs.geometry, smears.geometry, bitGeo]) g.dispose();
        for (const m of [tailMaterial, bodyMaterial, blobs.material, smears.material, bits.material, ...shells.map((s) => s.material)]) {
          (m as THREE.Material).dispose();
        }
        blobs.dispose();
        smears.dispose();
      },
    };
  },
} satisfies SkinDef;
