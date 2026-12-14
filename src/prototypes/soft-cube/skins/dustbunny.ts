// A dust bunny: the thing under the bed. Lint, hair, thread and crumbs felted into a lump with
// no edge to it, and it weighs nothing.
//
// The body is the felted core (drawn as shells of tangled fibre) inside a halo of loose strands
// (lines, each with its own tint and its own lag). Air is the whole of its physics (dustSim.ts):
// thrown, it stops in a hand's width and wafts on its own wake; it flattens against whatever it
// meets and fluffs back up slowly. Knocks shed wisps and motes that hang in the light and settle
// as tufts; pass near a tuft and static pulls it back on, so the bunny grows as it sweeps the
// room and shrinks as you beat it.
import * as THREE from 'three';
import { caughtGeometry, coreGeometry, fibreGeometry, FUZZ, lump, MAX_SHELLS, RADII, rng, SEG } from './dustMesh';
import { AIR, DEAD, dustSim, LANDED, MOTE, WISP } from './dustSim';
import type { Skin, SkinDef } from './types';

const SHELLS = [9, 12, MAX_SHELLS];
const FIBRES = [1900, 3400, 5400];
const LOOSE = [120, 180, 250];
const AMBIENT = [7, 11, 16]; // motes that are simply in the room
const SMUDGES = 14;
const HULL = 0.9; // the part of the core that collides; everything outside it gives
const REST = 0.33; // how far below the middle of the room it hangs, as a fraction of half.y

const common = /* glsl */ `
  uniform vec4 uDent[2];
  uniform vec3 uHalf;
  uniform vec3 uCenter;
  uniform vec3 uStreamA;
  uniform vec3 uStreamB;
  uniform vec3 uSwirl;
  uniform float uTime;
  uniform float uFlutter;
  // Where it was pressed it stays matted for a while (object space).
  vec3 dent(vec3 p){
    for (int i = 0; i < 2; i++) {
      float h = dot(p, uDent[i].xyz) - .07;
      if (h > 0.) p -= uDent[i].xyz * h * uDent[i].w;
    }
    return p;
  }
  // Nothing passes through a wall: it piles up flat against it and spreads.
  vec3 intoRoom(vec3 w, float eps){
    vec3 lim = uHalf - eps;
    vec3 over = max(abs(w) - lim, 0.);
    w = clamp(w, -lim, lim);
    vec3 away = w - uCenter;
    w += vec3(away.x * (over.y + over.z), away.y * (over.x + over.z), away.z * (over.x + over.y)) * 1.6;
    return clamp(w, -lim, lim);
  }
`;
const noise = /* glsl */ `
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+1.), f.x), f.y), f.z);
  }
`;
// The room's one ceiling panel, as every skin here sees it.
const LIGHT = 'normalize(vec3(-.22, 1., .38))';

export default {
  id: 'dustbunny',
  label: 'Dust bunny',
  order: 12,
  create({ feel, half, scene, cue, renderer, quality, reducedMotion: startCalm }) {
    Object.assign(feel, {
      mass: 0.25, grabResponse: 0.16, posFreq: 0.7, posDamp: 0.7, rotFreq: 0.22, rotDamp: 0.6,
      restitution: 0.02, wallFriction: 0.9, jellyFreq: 5, jellyDamp: 1.15, stretch: 0.075,
      squash: 0.75, maxStrain: 0.42, sink: 0.48,
    });
    const V = THREE.Vector3;
    const random = Math.random;
    const grown = rng(20261214); // the same bunny every time: it was looked at, not just generated
    const sim = dustSim(LOOSE[quality], random);
    sim.scatter(half, startCalm ? 5 : 9);

    const uniforms = {
      uDent: { value: [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(0, 1, 0, 0)] },
      uHalf: { value: half },
      uCenter: { value: new V() },
      uStreamA: { value: new V() },
      uStreamB: { value: new V() },
      uSwirl: { value: new V() },
      uTime: { value: 0 },
      uFlutter: { value: 1 },
    };
    const tmp0 = new V();
    const object = new THREE.Group();
    const fluff = new THREE.Group(); // scaled as it gathers and sheds
    object.add(fluff);

    // ---- the felted core: shells of tangled fibre, solid inside, ragged outside ----
    const coreGeo = coreGeometry();
    const shellAttr = coreGeo.getAttribute('aShell') as THREE.InstancedBufferAttribute;
    let shells = 0;
    const setShells = (n: number) => {
      if (n === shells) return;
      shells = n;
      for (let i = 0; i < n; i++) shellAttr.setX(i, i / (n - 1));
      shellAttr.needsUpdate = true;
      coreGeo.instanceCount = n;
    };
    setShells(SHELLS[quality]);
    const core = new THREE.Mesh(coreGeo, new THREE.ShaderMaterial({
      uniforms, alphaToCoverage: true,
      vertexShader: /* glsl */ `
        attribute float aShell;
        varying vec3 vObj; varying vec3 vN; varying vec3 vWorld; varying float vShell;
        ${common}
        void main(){
          vec3 base = position + normal * aShell * ${FUZZ.toFixed(3)};
          vObj = base;
          vShell = aShell;
          vec4 w = modelMatrix * vec4(dent(base), 1.);
          vec3 nW = normalize(mat3(modelMatrix) * normal);
          // The fuzz streams back, and the whole lump draws out into a teardrop behind.
          vec3 st = (uStreamA + uStreamB) * .5;
          float sp = length(st);
          vec3 sd = st / max(sp, 1e-4);
          float back = max(0., -dot(nW, sd));
          w.xyz -= sd * min(sp, 4.) * (aShell * aShell * .035 + back * back * back * .06);
          w.xyz = intoRoom(w.xyz, .004 + .012 * (1. - aShell));
          vN = nW;
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vObj; varying vec3 vN; varying vec3 vWorld; varying float vShell;
        ${noise}
        void main(){
          vec3 q = vObj;
          // How deep the fuzz is here: it is matted in places and stands off in others.
          float clump = n3(q * 5.5 + 3.);
          float lim = vShell / (.14 + 1.25 * clump);
          // Fibres are the contour lines of noise: thin, curved, crossing, never straight. Each is
          // kept at least a pixel and a half wide, so far off they thin out instead of breaking into dots.
          float f1 = n3(q * 34.), f2 = n3(q * 19. + 7.), f3 = n3(q * 58. + 2.);
          float a1 = abs(f1 - .5), a2 = abs(f2 - .5), a3 = abs(f3 - .5);
          vec3 wide = max(vec3(.04, .024, .06), vec3(fwidth(f1), fwidth(f2), fwidth(f3)) * 1.5);
          vec3 line = (1. - vec3(a1, a2, a3) / wide) * min(vec3(1.), vec3(.04, .024, .06) * 1.5 / wide);
          float fibre = max(max(line.x, line.y), line.z * .85);
          if (lim > 1.) discard;
          float need = mix(-1.2, .9, pow(lim, 1.1));
          float cover = (fibre - need) * 3.;
          if (cover <= 0.) discard;
          float tone = n3(q * 15. + 11.);
          vec3 col = mix(vec3(.47, .46, .46), vec3(.36, .38, .43), n3(q * 4.2));
          col = mix(col, vec3(.66, .64, .6), smoothstep(.55, .8, n3(q * 8. - 5.)) * .6);   // pale cotton
          col *= .8 + .36 * tone;
          // Flecks of whatever was worn in this room.
          float fleck = n3(q * 13. + 20.);
          float thin = step(a2, .024) * step(.4, fibre);
          col = mix(col, vec3(.17, .24, .5), smoothstep(.8, .85, fleck) * thin);
          col = mix(col, vec3(.6, .2, .22), smoothstep(.17, .13, fleck) * thin);
          vec3 N = normalize(vN), Vd = normalize(cameraPosition - vWorld);
          vec3 L = ${LIGHT};
          float wrap = max((dot(N, L) + .7) / 1.7, 0.);
          // It shadows itself: dark down in the felt, light where single fibres stand in the air.
          float depth = mix(.8, 1.05, pow(lim, .6));
          col *= depth * (.5 + .68 * wrap);
          float rim = pow(1. - abs(dot(N, Vd)), 2.5);
          col += vec3(.3, .29, .27) * rim * lim * (.4 + .6 * wrap);
          gl_FragColor = vec4(pow(col, vec3(2.2)), clamp(cover, 0., 1.));
          #include <colorspace_fragment>
        }`,
    }));
    core.frustumCulled = false;
    fluff.add(core);

    // ---- the haze between the fibres: too fine to draw one by one ----
    const HAZE = 9;
    const hazePos = new Float32Array(HAZE * 3), hazeLook = new Float32Array(HAZE * 2);
    for (let i = 0; i < HAZE; i++) {
      tmp0.set(grown() - 0.5, grown() - 0.5, grown() - 0.5).normalize();
      const r = i ? lump(tmp0) * (0.55 + 0.45 * grown()) : 0;
      hazePos.set([tmp0.x * r, tmp0.y * r, tmp0.z * r], i * 3);
      hazeLook.set([i ? 0.42 + 0.26 * grown() : 1.05, grown()], i * 2);
    }
    const hazeGeo = new THREE.BufferGeometry();
    hazeGeo.setAttribute('position', new THREE.BufferAttribute(hazePos, 3));
    hazeGeo.setAttribute('aLook', new THREE.BufferAttribute(hazeLook, 2));
    const uHeight = { value: 1 };
    const haze = new THREE.Points(hazeGeo, new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uHeight }, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec2 aLook; uniform float uHeight; varying float vSeed;
        ${common}
        void main(){
          vec4 w = modelMatrix * vec4(dent(position), 1.);
          w.xyz -= uStreamB * .05;
          w.xyz = intoRoom(w.xyz, .02);
          vSeed = aLook.y;
          gl_Position = projectionMatrix * viewMatrix * w;
          gl_PointSize = aLook.x * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w;
        }`,
      fragmentShader: /* glsl */ `
        varying float vSeed;
        ${noise}
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float n = n3(vec3(p * 2.2, vSeed * 30.)), f = n3(vec3(p * 9., vSeed * 11.));
          float r = length(p) + .32 * (n - .5);
          float a = (1. - smoothstep(.1, 1., r)) * (.55 + .45 * f);
          gl_FragColor = vec4(pow(vec3(.5, .5, .51) * (.8 + .3 * n), vec3(2.2)), a * .34);
          #include <colorspace_fragment>
        }`,
    }));
    haze.frustumCulled = false;
    haze.renderOrder = 1;
    fluff.add(haze);

    // ---- loose fibres: every one a line, tinted and lagging on its own ----
    const fibreGeo = fibreGeometry(FIBRES[quality], grown);
    const fibres = new THREE.LineSegments(fibreGeo, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 color; attribute vec3 aInfo;
        varying vec4 vColor;
        ${common}
        void main(){
          float reach = aInfo.x, seed = aInfo.y, t = aInfo.z;
          vec4 w = modelMatrix * vec4(dent(position), 1.);
          vec3 rel = w.xyz - uCenter;
          // Each hair answers the air in its own time: some at once, some late.
          vec3 st = mix(uStreamA, uStreamB, fract(seed * 7.31));
          float sp = length(st);
          float limp = reach / (reach + .05);
          vec3 d = -st / max(sp, 1e-4) * min(sp * (.1 + .22 * fract(seed * 3.7)), .95) * reach * limp;
          d -= cross(uSwirl, rel) * reach * .5;
          d.y -= reach * reach * .32;                       // long hairs hang
          d += vec3(sin(uTime * 1.7 + seed * 60. + reach * 8.), sin(uTime * 1.3 + seed * 33.), cos(uTime * 1.5 + seed * 47. + reach * 6.))
            * reach * limp * .07 * uFlutter;
          w.xyz = intoRoom(w.xyz + d, .003 + .012 * fract(seed * 5.3));
          vec3 L = ${LIGHT};
          float wrap = max((dot(normalize(rel + vec3(0., .02, 0.)), L) + .8) / 1.8, 0.);
          vec3 c = color.rgb * (.5 + .75 * wrap);
          c += (1. - color.rgb) * .22 * wrap * wrap * t;    // tips catch the panel
          vColor = vec4(pow(c, vec3(2.2)), color.a * smoothstep(0., .1, t) * pow(1. - t, .55));
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vColor;
        void main(){
          gl_FragColor = vColor;
          #include <colorspace_fragment>
        }`,
    }));
    fibres.frustumCulled = false;
    fibres.renderOrder = 2;
    fluff.add(fibres);

    // ---- what got caught in it ----
    const caughtGeo = caughtGeometry(grown);
    const caught = new THREE.Mesh(caughtGeo, new THREE.ShaderMaterial({
      uniforms, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec3 color; attribute float aMat;
        varying vec3 vColor; varying vec3 vN; varying vec3 vWorld; varying float vMat; varying vec3 vObj;
        ${common}
        void main(){
          vec4 w = modelMatrix * vec4(dent(position), 1.);
          w.xyz = intoRoom(w.xyz, .006);
          vColor = color; vMat = aMat; vObj = position;
          vN = normalize(mat3(modelMatrix) * normal);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying vec3 vN; varying vec3 vWorld; varying float vMat; varying vec3 vObj;
        ${noise}
        void main(){
          vec3 N = normalize(vN);
          if (!gl_FrontFacing) N = -N;
          vec3 Vd = normalize(cameraPosition - vWorld), L = ${LIGHT};
          float wrap = max((dot(N, L) + .5) / 1.5, 0.);
          vec3 col;
          if (vMat > 1.5) {
            // Foil: it shows you the room, and now and then the panel itself.
            vec3 R = reflect(-Vd, N);
            float sky = smoothstep(-.3, .9, R.y);
            float panel = smoothstep(.93, .985, dot(R, L));
            col = vColor * mix(.16, .95, sky) + vec3(2.6) * panel;
          } else if (vMat > .5) {
            float pit = n3(vObj * 420.);
            col = vColor * (.45 + .7 * wrap) * (.7 + .45 * pit);
          } else {
            // Spun thread: plies wound round it, a little fuzz of its own.
            float ply = .82 + .18 * sin(dot(vObj, vec3(900., 1300., 700.)));
            col = vColor * (.42 + .8 * wrap) * ply;
            col += .1 * pow(1. - abs(dot(N, Vd)), 2.) * wrap;
          }
          gl_FragColor = vec4(pow(col, vec3(2.2)), 1.);
          #include <colorspace_fragment>
        }`,
    }));
    caught.frustumCulled = false;
    fluff.add(caught);

    // ---- loose fluff: motes, wisps in the air, tufts on the floor ----
    const N = sim.count;
    const loosePos = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const looseLook = new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); // size, alpha, seed, kind
    const looseGeo = new THREE.BufferGeometry();
    looseGeo.setAttribute('position', loosePos);
    looseGeo.setAttribute('aLook', looseLook);
    looseGeo.setDrawRange(0, 0);
    const loose = new THREE.Points(looseGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uHeight, uTime: uniforms.uTime, uHalf: uniforms.uHalf },
      vertexShader: /* glsl */ `
        attribute vec4 aLook; uniform float uHeight; uniform float uTime; uniform vec3 uHalf;
        varying vec4 vLook; varying float vGlint;
        void main(){
          vLook = aLook;
          // A mote is nothing until it turns in the light; the nearer the panel, the more often.
          float lit = smoothstep(-.6, .9, position.y / uHalf.y);
          float turn = pow(.5 + .5 * sin(uTime * (1.5 + aLook.z * 4.) + aLook.z * 90.), 10.);
          vGlint = turn * (.2 + .8 * lit);
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(aLook.w < .5 ? 2. : 4., aLook.x * (1. + vGlint * step(aLook.w, .5)) * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vLook; varying float vGlint;
        float h2(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031, .103, .0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float r = length(p);
          vec3 col; float a;
          if (vLook.w < .5) {
            a = (1. - smoothstep(.15, 1., r * r)) * (.45 + .55 * vGlint);
            col = mix(vec3(.4, .39, .38), vec3(1., .97, .88), vGlint);
          } else {
            // A wisp is a scribble of a few fibres; lying on the floor it is a small soft ball.
            float sn = sin(vLook.z * 40.), cs = cos(vLook.z * 40.);
            p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
            float tuft = step(1.5, vLook.w);
            float n = n2(p * 2.3 + vLook.z * 37.), m = n2(p * 4.1 - vLook.z * 11.), k = n2(p * 7. + vLook.z * 5.);
            float strand = max(max(1. - abs(n - .5) / max(.045, fwidth(n) * 1.3), (1. - abs(m - .5) / max(.05, fwidth(m) * 1.3)) * .85), (1. - abs(k - .5) / max(.07, fwidth(k) * 1.3)) * .6 * tuft);
            strand = clamp(strand, 0., 1.) * (1. - smoothstep(.4, 1., r + .25 * (n - .5)));
            float haze = (1. - smoothstep(0., mix(.62, .8, tuft), r)) * mix(.2, .5, tuft);
            a = clamp(strand * mix(.7, .45, tuft) + haze, 0., 1.);
            col = mix(vec3(.36, .36, .37), vec3(.56, .55, .53), m) * mix(1., .8, tuft * (1. - smoothstep(-.6, .4, p.y)));
          }
          gl_FragColor = vec4(pow(col, vec3(2.2)), a * vLook.y);
          #include <colorspace_fragment>
        }`,
    }));
    loose.frustumCulled = false;
    loose.renderOrder = 3;
    scene.add(loose);

    // ---- a grey smudge where it brushed the wall ----
    const smudges = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec2 iSmudge; // fade, seed
        varying vec2 vUv; varying vec2 vSmudge;
        void main(){ vUv = position.xy; vSmudge = iSmudge; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec2 vSmudge;
        ${noise}
        void main(){
          float blot = n3(vec3(vUv * 2.4, vSmudge.y * 19.));
          float body = 1. - smoothstep(.1, 1., length(vUv) + .5 * (blot - .5));
          float grain = n3(vec3(vUv * vec2(9., 46.), vSmudge.y * 7.));
          float lint = smoothstep(.9, 1., 1. - abs(n3(vec3(vUv * 7., vSmudge.y * 31.)) - .5) / .03) * body;
          gl_FragColor = vec4(vec3(.13, .13, .14), vSmudge.x * (body * body * (.3 + .7 * grain) * .2 + lint * .26));
          #include <colorspace_fragment>
        }`,
    }), SMUDGES);
    const smudgeData = new THREE.InstancedBufferAttribute(new Float32Array(SMUDGES * 2), 2).setUsage(THREE.DynamicDrawUsage);
    smudges.geometry.setAttribute('iSmudge', smudgeData);
    smudges.frustumCulled = false;
    smudges.count = 0;
    smudges.renderOrder = 1;
    scene.add(smudges);
    const smudgePool = Array.from({ length: SMUDGES }, () => ({ age: 99, life: 1, m: new THREE.Matrix4(), seed: 0 }));
    let smudgeNext = 0;

    const tmp = new V(), tan = new V(), bin = new V(), streamA = uniforms.uStreamA.value, streamB = uniforms.uStreamB.value;
    const bufferSize = new THREE.Vector2();
    const dents = uniforms.uDent.value;
    let simTime = random() * 40, calm = startCalm, grow = 1, live = quality;
    let rustleIn = 0, smudgeIn = 0, trail = 0, whooshed = false;

    // An ellipsoid, a little inside the felt: the fuzz and the halo are not there to collide.
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const a = RADII.x * HULL * grow, b = RADII.y * HULL * grow, c = RADII.z * HULL * grow;
      local.set(a * a * direction.x, b * b * direction.y, c * c * direction.z);
      local.multiplyScalar(1 / (Math.sqrt(local.dot(direction)) || 1));
    };

    function press(localPoint: THREE.Vector3, amount: number) {
      tmp.copy(localPoint).normalize();
      // Deepen a dent that is already on that side, else take over the shallower one.
      let slot = dents[0].w < dents[1].w ? 0 : 1;
      for (let i = 0; i < 2; i++) if (dents[i].w > 0.02 && dents[i].x * tmp.x + dents[i].y * tmp.y + dents[i].z * tmp.z > 0.55) slot = i;
      const dn = dents[slot];
      dn.set(tmp.x, tmp.y, tmp.z, Math.min(0.62, Math.max(dn.w, amount)));
    }
    function smudge(point: THREE.Vector3, normal: THREE.Vector3, along: THREE.Vector3, size: number, life: number) {
      if (normal.z < -0.5 && point.z > 0) return; // never the glass
      const s = smudgePool[smudgeNext++ % SMUDGES];
      tan.copy(along).addScaledVector(normal, -along.dot(normal));
      if (tan.lengthSq() < 1e-4) tan.set(random() - 0.5, random() - 0.5, random() - 0.5).addScaledVector(normal, -tan.dot(normal));
      tan.normalize();
      bin.crossVectors(normal, tan);
      const stretch = 1 + Math.min(1.2, along.length() * 0.35);
      tmp.copy(point).addScaledVector(normal, 0.003);
      s.m.makeBasis(tan.multiplyScalar(size * stretch), bin.multiplyScalar(size), normal).setPosition(tmp);
      s.age = 0;
      s.life = life;
      s.seed = random();
    }
    /** A breath of fluff from `at`, thrown mostly along `away`. */
    function burst(at: THREE.Vector3, away: THREE.Vector3, speed: number, wisps: number, motes: number) {
      for (let i = wisps + motes; i > 0; i--) {
        tmp.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(2);
        const out = speed * (0.25 + 0.75 * random());
        sim.shed(
          at.x + tmp.x * 0.12, at.y + tmp.y * 0.12, at.z + tmp.z * 0.12,
          away.x * out * 0.5 + tmp.x * out, away.y * out * 0.5 + tmp.y * out + 0.15 * random(), away.z * out * 0.5 + tmp.z * out,
          i > motes ? WISP : MOTE, true,
        );
      }
    }

    const skin: Skin = {
      object,
      color: new THREE.Color(0.5, 0.5, 0.51),
      shadow: 0.3,
      shadowSize: 0.75,
      fixedUpdate({ dt, body }) {
        body.shapeSupport = support;
        simTime += dt;
        // The host's spring would hold it dead centre; let it hang lower, where dust ends up.
        sim.air(body.vel, body.spin, dt, simTime, feel.posFreq * feel.posFreq * REST * half.y, calm);
      },
      update({ dt, body, reducedMotion, quality: q }) {
        calm = reducedMotion;
        if (q !== live) {
          live = q;
          setShells(SHELLS[Math.min(q, quality)]);
          fibreGeo.setDrawRange(0, FIBRES[Math.min(q, quality)] * SEG * 2);
        }
        const few = reducedMotion ? 0.4 : 1;
        const speed = body.vel.length();
        const radius = RADII.x * grow;

        // ---- knocks: a puff of what it is made of, a dent, a smudge ----
        for (const hit of body.hits) {
          const s = hit.speed;
          press(hit.localPoint, Math.min(0.62, 0.2 + s * 0.18));
          if (s < 0.2) continue;
          const hard = Math.min(1, s / 3.2);
          tmp.copy(hit.point).addScaledVector(hit.normal, 0.06);
          burst(tmp, hit.normal, 0.5 + s * 0.45, Math.round(few * (s > 0.7 ? 2 + hard * 12 : 0)), Math.round(few * (4 + hard * 30)));
          smudge(hit.point, hit.normal, hit.tangent, radius * (0.7 + 0.5 * hard), 8 + 6 * hard);
          // The host voices anything harder; softer touches are only air.
          if (s < 0.68) cue?.('puff', hit.point.x, 0.3 + s * 0.6);
        }
        // ---- lying against a wall: it stays flat, and dragging it leaves lint behind ----
        rustleIn -= dt;
        smudgeIn -= dt;
        for (const c of body.contactList) {
          if (!c.touching) continue;
          press(c.localPoint, c.front ? 0.25 : 0.42);
          if (c.front) continue;
          tmp.copy(body.vel).addScaledVector(c.normal, -body.vel.dot(c.normal));
          const slide = tmp.length() + body.spin.length() * radius * 0.5;
          if (slide < 0.35) continue;
          if (rustleIn <= 0) {
            rustleIn = 0.16 + random() * 0.14;
            cue?.('rustle', c.point.x, Math.min(1, 0.25 + slide * 0.3));
          }
          if (smudgeIn <= 0) {
            smudgeIn = 0.14;
            smudge(c.point, c.normal, tmp, radius * 0.6, 6 + random() * 3);
            if (random() < few) sim.shed(c.point.x, c.point.y, c.point.z, tmp.x * 0.2, tmp.y * 0.2, tmp.z * 0.2, random() < 0.12 ? WISP : MOTE, true);
          }
        }
        // ---- thrown fast it comes apart a little behind itself ----
        if (speed > 1.6) {
          trail += dt * (speed - 1.6) * 9 * few;
          while (trail >= 1) {
            trail--;
            tmp.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(radius * 1.2).addScaledVector(body.vel, -radius * 0.7 / speed).add(body.pos);
            sim.shed(tmp.x, tmp.y, tmp.z, body.vel.x * 0.25, body.vel.y * 0.25, body.vel.z * 0.25, speed > 2.6 && random() < 0.16 ? WISP : MOTE, true);
          }
        }
        if (speed > 3 && !whooshed) { whooshed = true; cue?.('puff', body.pos.x, Math.min(1, speed / 6)); }
        else if (speed < 1.2) whooshed = false;
        // ---- the dust that was always in the air ----
        if (sim.state.motes < AMBIENT[live] * few && random() < dt * 3) {
          sim.shed((random() * 2 - 1) * half.x * 0.9, (random() * 1.5 - 0.5) * half.y * 0.95, (random() * 2 - 1) * half.z * 0.9, 0, 0, 0, MOTE, false);
        }

        sim.step(dt, body.pos, radius, simTime, half, reducedMotion);
        for (let i = 0; i < sim.state.eventCount; i++) {
          const e = sim.events[i];
          cue?.('rustle', e.x, 0.2 + e.size * 3);
        }
        sim.state.eventCount = 0;

        // ---- size: what it has gathered, less what was knocked off ----
        grow += (Math.sqrt(sim.state.mass) - grow) * (1 - Math.exp(-dt * 2.5));
        fluff.scale.setScalar(grow);
        skin.shadowSize = 0.75 * grow;

        // ---- fibres trail the air; dents fluff back out ----
        streamA.lerp(body.vel, 1 - Math.exp(-dt / 0.07));
        streamB.lerp(body.vel, 1 - Math.exp(-dt / 0.34));
        uniforms.uSwirl.value.lerp(body.spin, 1 - Math.exp(-dt / 0.2));
        uniforms.uCenter.value.copy(body.pos);
        uniforms.uTime.value = simTime;
        uniforms.uFlutter.value = reducedMotion ? 0.25 : 1;
        const refluff = Math.exp(-dt / 1.9);
        dents[0].w *= refluff;
        dents[1].w *= refluff;

        // ---- loose fluff ----
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const P = loosePos.array as Float32Array, Lk = looseLook.array as Float32Array;
        const { p, age, life, size, seed, kind, mode } = sim;
        let n = 0;
        for (let i = 0; i < N; i++) {
          if (mode[i] === DEAD) continue;
          let alpha: number, look: number;
          if (kind[i] === MOTE) {
            alpha = 0.7 * Math.min(1, age[i] * 2.5, (life[i] - age[i]) * 1.2);
            look = 0;
          } else if (mode[i] === AIR) {
            alpha = Math.min(1, 0.25 + age[i] * 5);
            look = 1;
          } else {
            alpha = Math.min(1, (life[i] - age[i]) * 0.25);
            look = 2;
          }
          P[n * 3] = p[i * 3]; P[n * 3 + 1] = p[i * 3 + 1]; P[n * 3 + 2] = p[i * 3 + 2];
          Lk[n * 4] = size[i] * (mode[i] === LANDED ? 0.85 : 1);
          Lk[n * 4 + 1] = Math.max(0, alpha);
          Lk[n * 4 + 2] = seed[i];
          Lk[n * 4 + 3] = look;
          n++;
        }
        looseGeo.setDrawRange(0, n);
        loosePos.needsUpdate = looseLook.needsUpdate = true;

        // ---- smudges fade ----
        n = 0;
        for (const s of smudgePool) {
          if (s.age >= s.life) continue;
          s.age += dt;
          smudges.setMatrixAt(n, s.m);
          smudgeData.setXY(n++, Math.min(1, s.age * 6) * (1 - THREE.MathUtils.smoothstep(s.age, s.life * 0.35, s.life)), s.seed);
        }
        smudges.count = n;
        smudges.instanceMatrix.needsUpdate = smudgeData.needsUpdate = true;
      },
      resize(h) {
        // The floor moved: what lay on it is gone, and the room's own fluff is laid out again.
        sim.clear();
        sim.scatter(h, calm ? 5 : 9);
        for (const s of smudgePool) s.age = 99;
        smudges.count = 0;
        looseGeo.setDrawRange(0, 0);
      },
      dispose() {
        loose.removeFromParent();
        smudges.removeFromParent();
        coreGeo.dispose();
        hazeGeo.dispose();
        (haze.material as THREE.Material).dispose();
        fibreGeo.dispose();
        caughtGeo.dispose();
        looseGeo.dispose();
        (core.material as THREE.Material).dispose();
        (fibres.material as THREE.Material).dispose();
        (caught.material as THREE.Material).dispose();
        (loose.material as THREE.Material).dispose();
        smudges.geometry.dispose();
        (smudges.material as THREE.Material).dispose();
        smudges.dispose();
      },
    };
    return skin;
  },
} satisfies SkinDef;
