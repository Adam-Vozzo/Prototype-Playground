// A stack of old televisions: a walnut console, a yellowed plastic table set and a little
// black-and-white portable, put down one on the other a bit crooked and left switched on.
//
// The console is the cube's body. The two sets above ride it loose (crtSim.ts): they shear and
// rock when the stack is shoved, a hard knock throws one clear to swing on its cable and bang
// about until it is hauled back up. Every tube runs a live picture, and every knock does to the
// picture what it would: the channel jumps (a blank, a burst of snow, the new picture snapping
// in), the frame rolls, lines tear, the colour drops out, the shadow mask picks up a rainbow
// stain until the degauss coil thumps it clean, the glass cracks, and a set whose plug has been
// pulled collapses to a line, then a dot, then has to warm up again. Shaking it does the same
// continuously.
//
// Hit hard enough, a tube IMPLODES (crtSim decides which): a white flash, the face gone to a
// ragged hole with the gun and the torn shadow mask behind it, glass everywhere (crtGlass.ts),
// sparks, smoke, the room's light dipping, and every other picture jumping. The set sits dark
// and smoking until a new tube grows in.
import * as THREE from 'three';
import { crtGlass } from './crtGlass';
import { ANTENNA_LENGTH, plugGeometry, SCREENS, setGeometry } from './crtMesh';
import {
  caseFragment, caseVertex, cableFragment, cableVertex, haloFragment, haloVertex, screenFragment, screenVertex,
  shardFragment, shardVertex, sparkFragment, sparkVertex,
} from './crtShaders';
import { crtSim, ROPE_NODES, ROPES, SCALE, SEATED, SET_HALF, SET_HOME, SET_YAW, SETS, UNIT_HALF } from './crtSim';
import type { SkinDef } from './types';

const SUB = 3;
const RINGS = (ROPE_NODES - 1) * SUB + 1;
const SIDES = 6;
const BITS = [200, 320, 460];
const SHARDS = [60, 110, 170];
const SPARKS = 80;
const SCUFFS = 14;
const CHANNELS = 9;
const CHIP = 0, SPARK = 1, DUST = 2, SMOKE = 3;
// Average light of each programme, linear RGB.
const MEAN = [
  [0.4, 0.42, 0.46], [0.36, 0.36, 0.33], [0.4, 0.4, 0.4], [0.42, 0.24, 0.22], [0.3, 0.3, 0.3],
  [0.36, 0.56, 0.5], [0.16, 0.26, 0.52], [0.05, 0.09, 0.4], [0.04, 0.3, 0.1],
];
/** How much light a full-brightness console screen throws into the room (Skin.glow). */
const THROW = 3.6;
const HALO = 2.7;
/** Relative size of the three tubes. */
const AREA = [1, 0.62, 0.26];
const ON = 0, COLLAPSE = 1, OFF = 2, WARM = 3;
const REST_PITCH = 0.13, REST_YAW = 0.34;

export default {
  id: 'crt',
  label: 'CRT stack',
  order: 9,
  create({ feel, half, scene, shake, cue, quality: startQuality, renderer }) {
    Object.assign(feel, {
      mass: 3.3, grabResponse: 1.5, posFreq: 2.1, posDamp: 0.62, rotFreq: 0.05, rotDamp: 0.5,
      restitution: 0.14, wallFriction: 0.9, jellyFreq: 30, jellyDamp: 0.9, stretch: 0,
      squash: 0.05, maxStrain: 0.012,
    });
    const random = Math.random;
    const sim = crtSim(random);
    const V = THREE.Vector3;
    const tmp = new V(), tmp2 = new V(), tan = new V(), nor = new V(), bin = new V(), fwd = new V();
    const qe = new THREE.Quaternion();
    const euler = new THREE.Euler();
    let calm = false, simTime = 0;

    // The open front of the room shows in each tube as a soft upright highlight. Place it so that,
    // with the stack at rest, it sits high and to the left on every screen; it slides as they move.
    const windowFor = (i: number) => {
      const s = SCREENS[i], u = -0.42, v = 0.46;
      const n = new V((s.bulge * u) / s.a, (s.bulge * v) / s.b, 1).normalize();
      n.applyAxisAngle(new V(0, 1, 0), SET_YAW[i] + (i === 2 ? SET_YAW[1] : 0)).applyEuler(new THREE.Euler(REST_PITCH, REST_YAW, 0));
      return new V(0, 0, -1).reflect(n).normalize();
    };

    // ---- the sets ----
    const shared = { uHalf: { value: half }, uLightH: { value: new THREE.Vector2(0.6, 0.56) } };
    const uTime = { value: 0 }, uFrame = { value: 0 };
    const object = new THREE.Group();
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const sets = Array.from({ length: SETS }, (_, i) => {
      const { body, screen } = setGeometry(i);
      const s = SCREENS[i];
      const caseMat = new THREE.ShaderMaterial({
        vertexShader: caseVertex, fragmentShader: caseFragment,
        uniforms: {
          ...shared, uKind: { value: i }, uSetHalf: { value: UNIT_HALF[i] }, uScreen: { value: new THREE.Vector4(s.x, s.y, s.a, s.b) },
          uScreenCol: { value: new V() }, uWarm: { value: 1 }, uWhip: { value: new THREE.Vector2() },
          uAbove: { value: new V(i < 2 ? UNIT_HALF[i + 1].x : 0, i < 2 ? UNIT_HALF[i + 1].z : 0, i < 2 ? 1 : 0) }, uFlash: { value: 0 },
        },
      });
      const screenMat = new THREE.ShaderMaterial({
        vertexShader: screenVertex, fragmentShader: screenFragment,
        uniforms: {
          ...shared, uTime, uFrame, uChan: { value: 0 }, uMono: { value: i === 2 ? 1 : 0 }, uLines: { value: [40, 33, 25][i] },
          uAspect: { value: s.a / s.b }, uPower: { value: new THREE.Vector4(1, 1, 1, 1) }, uSig: { value: new THREE.Vector4() },
          uMag: { value: new THREE.Vector4(0, 0, 0, random()) }, uMagPos: { value: new THREE.Vector2() },
          uCrack: { value: new THREE.Vector4(0, 0, 0, random()) }, uMean: { value: new V() }, uFlash: { value: 0 }, uWindow: { value: windowFor(i) },
          uSig2: { value: new THREE.Vector4(0, 1, 0, 0) }, uBreak: { value: new THREE.Vector4(0, random(), 0, 0) },
          uHoleAt: { value: new THREE.Vector2() }, uHeal: { value: 0 }, uGlassHalf: { value: new THREE.Vector2(s.a, s.b) },
        },
      });
      const haloMat = new THREE.ShaderMaterial({
        vertexShader: haloVertex, fragmentShader: haloFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uCol: { value: new V() }, uSpread: { value: HALO } },
      });
      const haloGeo = new THREE.PlaneGeometry(s.a * 2 * HALO, s.b * 2 * HALO);
      const mesh = new THREE.Mesh(body, caseMat);
      const glass = new THREE.Mesh(screen, screenMat);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(s.x, s.y, s.z + s.bulge + 0.014);
      halo.renderOrder = 3;
      mesh.add(glass, halo);
      mesh.frustumCulled = glass.frustumCulled = halo.frustumCulled = false;
      geometries.push(haloGeo);
      materials.push(haloMat);
      if (i === 0) {
        mesh.position.copy(SET_HOME[0]);
        mesh.scale.setScalar(SCALE);
        object.add(mesh);
      } else {
        mesh.matrixAutoUpdate = false;
        scene.add(mesh);
      }
      geometries.push(body, screen);
      materials.push(caseMat, screenMat);
      return {
        mesh, caseMat, screenMat, haloMat,
        chan: [1, 3, 6][i], power: ON, clock: 0, offFor: 0,
        // channel change: due in, picture blanked, colour (1 = full), tracking noise, which way it rolls
        jumpIn: 0, tuned: 9, blank: 0, chroma: 1, track: 0, dir: i === 1 ? -1 : 1,
        // a burst tube: the hole, the new glass growing in, arcing, hot heaters, smoke, arcs still to come
        hole: 0, heal: 0, arc: 0, arcIn: 0, arcs: 0, heat: 0, smoke: 0, smokeOwed: 0,
        w: 1, h: 1, bright: 1, warm: 1,
        roll: 0, rollV: 0, slipIn: i === 1 ? 1.5 : 6 + random() * 8,
        tear: 0, snow: 0, hum: 0,
        dg: 0, dgT: 9, dgIn: 0, purity: 0,
        crack: 0, crackGoal: 0, crackAge: 0,
        flash: 0, flicker: 1, mean: new V(),
      };
    });
    // Grabbing anywhere on the stack takes hold of it.
    const proxyGeo = new THREE.BoxGeometry(0.72 * SCALE, 1.2 * SCALE, 0.44 * SCALE);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    object.add(new THREE.Mesh(proxyGeo, proxyMat));
    geometries.push(proxyGeo);
    materials.push(proxyMat);

    // ---- cables: one tube each, and the plug on the end of the mains lead ----
    const cableVerts = ROPES * RINGS * SIDES;
    const cablePos = new THREE.BufferAttribute(new Float32Array(cableVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const cableNormal = new THREE.BufferAttribute(new Float32Array(cableVerts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const cableAlong = new Float32Array(cableVerts);
    const cableColor = new Float32Array(cableVerts * 3);
    const cableIndex: number[] = [];
    const cableTint = [[0.025, 0.024, 0.024], [0.2, 0.19, 0.17], [0.46, 0.43, 0.36]];
    const cableRadius = [0.0075 * SCALE, 0.0062 * SCALE, 0.0052 * SCALE];
    for (let r = 0; r < ROPES; r++) {
      for (let i = 0; i < RINGS; i++) {
        for (let j = 0; j < SIDES; j++) {
          const v = (r * RINGS + i) * SIDES + j;
          cableColor.set(cableTint[r], v * 3);
          cableAlong[v] = i / RINGS + r;
          if (i < RINGS - 1) {
            const b = (r * RINGS + i) * SIDES + ((j + 1) % SIDES);
            cableIndex.push(v, b, v + SIDES, b, b + SIDES, v + SIDES);
          }
        }
      }
    }
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setIndex(cableIndex);
    cableGeo.setAttribute('position', cablePos);
    cableGeo.setAttribute('normal', cableNormal);
    cableGeo.setAttribute('color', new THREE.BufferAttribute(cableColor, 3));
    cableGeo.setAttribute('aAlong', new THREE.BufferAttribute(cableAlong, 1));
    const cableMat = new THREE.ShaderMaterial({ vertexShader: cableVertex, fragmentShader: cableFragment, uniforms: { ...shared } });
    const cables = new THREE.Mesh(cableGeo, cableMat);
    cables.frustumCulled = false;
    scene.add(cables);
    const plugGeo = plugGeometry();
    const plugMat = new THREE.ShaderMaterial({
      vertexShader: caseVertex, fragmentShader: caseFragment,
      uniforms: {
        ...shared, uKind: { value: 2 }, uSetHalf: { value: new V(1, 1, 1) }, uScreen: { value: new THREE.Vector4(0, 0, 1, 1) },
        uScreenCol: { value: new V() }, uWarm: { value: 0 }, uWhip: { value: new THREE.Vector2() }, uAbove: { value: new V() }, uFlash: { value: 0 },
      },
    });
    const plug = new THREE.Mesh(plugGeo, plugMat);
    plug.scale.setScalar(SCALE);
    plug.frustumCulled = false;
    scene.add(plug);
    geometries.push(cableGeo, plugGeo);
    materials.push(cableMat, plugMat);
    const centre = Array.from({ length: RINGS }, () => new V());
    const ctrl = Array.from({ length: ROPE_NODES }, () => new V());

    function writeCables() {
      const P = cablePos.array as Float32Array, Nn = cableNormal.array as Float32Array;
      for (let r = 0; r < ROPES; r++) {
        for (let k = 0; k < ROPE_NODES; k++) ctrl[k].fromArray(sim.rope, (r * ROPE_NODES + k) * 3);
        let n = 0;
        for (let i = 0; i < ROPE_NODES - 1; i++) {
          const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ROPE_NODES - 1, i + 2)];
          const steps = i === ROPE_NODES - 2 ? SUB + 1 : SUB;
          for (let j = 0; j < steps; j++) {
            const t = j / SUB, t2 = t * t, t3 = t2 * t;
            centre[n++].set(
              0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3),
              0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3),
              0.5 * (2 * p1.z + (p2.z - p0.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (3 * p1.z - p0.z - 3 * p2.z + p3.z) * t3),
            );
          }
        }
        // Flex that spent years wound round the back of a set keeps the kinks.
        for (let i = 1; i < RINGS; i++) {
          const f = Math.min(1, i / 6) * (r === 0 ? 1 : Math.min(1, (RINGS - 1 - i) / 6));
          centre[i].x += 0.0045 * f * (Math.sin(i * 0.47 + r * 2) + 0.6 * Math.sin(i * 1.13 + r));
          centre[i].z += 0.0045 * f * (Math.cos(i * 0.39 + r) + 0.6 * Math.sin(i * 0.97));
        }
        nor.set(0.31, 0.23, 0.92);
        const rad = cableRadius[r];
        for (let i = 0; i < RINGS; i++) {
          tan.subVectors(centre[Math.min(RINGS - 1, i + 1)], centre[Math.max(0, i - 1)]).normalize();
          nor.addScaledVector(tan, -nor.dot(tan));
          if (nor.lengthSq() < 1e-6) nor.set(tan.y, tan.z, tan.x).addScaledVector(tan, -nor.dot(tan));
          nor.normalize();
          bin.crossVectors(tan, nor);
          for (let j = 0; j < SIDES; j++) {
            const t = (j / SIDES) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
            const v = ((r * RINGS + i) * SIDES + j) * 3;
            const nx = nor.x * cs + bin.x * sn, ny = nor.y * cs + bin.y * sn, nz = nor.z * cs + bin.z * sn;
            P[v] = centre[i].x + nx * rad; P[v + 1] = centre[i].y + ny * rad; P[v + 2] = centre[i].z + nz * rad;
            Nn[v] = nx; Nn[v + 1] = ny; Nn[v + 2] = nz;
          }
        }
        if (r === 0) {
          // The plug hangs off the end of the lead, pins leading.
          tan.subVectors(ctrl[ROPE_NODES - 1], ctrl[ROPE_NODES - 2]).normalize();
          plug.quaternion.setFromUnitVectors(tmp.set(0, -1, 0), tan);
          plug.position.copy(ctrl[ROPE_NODES - 1]).addScaledVector(tan, 0.02 * SCALE);
        }
      }
      cablePos.needsUpdate = cableNormal.needsUpdate = true;
    }

    // ---- what comes off them: glass, sparks, dust ----
    const maxBits = BITS[startQuality];
    const bitPos = new THREE.BufferAttribute(new Float32Array(maxBits * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const bitLook = new THREE.BufferAttribute(new Float32Array(maxBits * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const bitData = new THREE.BufferAttribute(new Float32Array(maxBits * 3), 3).setUsage(THREE.DynamicDrawUsage); // size, kind, seed
    const bitGeo = new THREE.BufferGeometry();
    bitGeo.setAttribute('position', bitPos);
    bitGeo.setAttribute('aLook', bitLook);
    bitGeo.setAttribute('aData', bitData);
    const uHeight = { value: 1 };
    const bitMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight, uTime },
      vertexShader: /* glsl */ `
        attribute vec4 aLook; attribute vec3 aData; uniform float uHeight; varying vec4 vLook; varying vec2 vData;
        void main(){
          vLook = aLook; vData = aData.yz;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(1.5, aData.x * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; varying vec4 vLook; varying vec2 vData;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float a;
          vec3 c = vLook.rgb;
          float t = vData.y * 6.2832;
          vec2 q = mat2(cos(t), -sin(t), sin(t), cos(t)) * p;
          if (vData.x < .5) {
            // A crumb of tube glass: a sliver with one bright face.
            a = step(abs(q.x) * (1.3 + vData.y) + abs(q.y) * .9 + q.y * .5, .8);
            c *= .55 + .9 * step(.0, q.x + q.y * .4);
          } else if (vData.x < 2.5) {
            a = (1. - smoothstep(0., 1., dot(p, p))) * .6;
          } else {
            // Smoke: a soft lump, never quite round.
            float d = length(q) + .2 * sin(q.x * 3.1 + vData.y * 20.) * sin(q.y * 2.7 + vData.y * 11.);
            a = 1. - smoothstep(.0, 1., d);
          }
          gl_FragColor = vec4(c, vLook.a * a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const bits = new THREE.Points(bitGeo, bitMat);
    bits.frustumCulled = false;
    bits.renderOrder = 2;
    scene.add(bits);
    geometries.push(bitGeo);
    materials.push(bitMat);
    const pool = Array.from({ length: maxBits }, () => ({ kind: CHIP, p: new V(), v: new V(), age: 99, life: 0, size: 0, seed: 0, rest: false }));
    let bitNext = 0, bitCap = maxBits;
    function emit(kind: number, at: THREE.Vector3, vel: THREE.Vector3, spread: number) {
      const b = pool[bitNext++ % bitCap];
      b.kind = kind; b.age = 0; b.rest = false; b.seed = random();
      b.p.copy(at);
      b.v.copy(vel).addScaledVector(tmp2.randomDirection(), spread * (0.25 + random()));
      b.life = kind === CHIP ? 7 + random() * 5 : kind === SPARK ? 0.35 + random() * 0.75 : kind === SMOKE ? 2.6 + random() * 2 : 1.3 + random() * 1.3;
      b.size = kind === CHIP ? 0.01 + random() * random() * 0.022 : kind === SPARK ? 0.007 + random() * 0.007 : kind === SMOKE ? 0.1 + random() * 0.08 : 0.06 + random() * 0.07;
    }

    // ---- sparks: streaks, drawn as instanced quads ----
    const sparkGeo = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    sparkGeo.setIndex(quad.index);
    sparkGeo.setAttribute('position', quad.attributes.position);
    const sparkPos = new THREE.InstancedBufferAttribute(new Float32Array(SPARKS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const sparkVel = new THREE.InstancedBufferAttribute(new Float32Array(SPARKS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const sparkLook = new THREE.InstancedBufferAttribute(new Float32Array(SPARKS * 2), 2).setUsage(THREE.DynamicDrawUsage);
    sparkGeo.setAttribute('iPos', sparkPos);
    sparkGeo.setAttribute('iVel', sparkVel);
    sparkGeo.setAttribute('iLook', sparkLook);
    sparkGeo.instanceCount = 0;
    const sparkMat = new THREE.ShaderMaterial({ vertexShader: sparkVertex, fragmentShader: sparkFragment, transparent: true, depthWrite: false });
    const sparks = new THREE.Mesh(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    sparks.renderOrder = 4;
    scene.add(sparks);
    geometries.push(sparkGeo, quad);
    materials.push(sparkMat);

    // ---- the glass itself ----
    const maxShards = SHARDS[startQuality];
    const glass = crtGlass(maxShards, random);
    const uTube = { value: new V() };
    const shardMat = new THREE.ShaderMaterial({
      vertexShader: shardVertex, fragmentShader: shardFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...shared, uTube },
    });
    const shardMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), shardMat, maxShards);
    const shardLook = new THREE.InstancedBufferAttribute(new Float32Array(maxShards * 2), 2).setUsage(THREE.DynamicDrawUsage);
    shardMesh.geometry.setAttribute('iLook', shardLook);
    shardMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    shardMesh.frustumCulled = false;
    shardMesh.renderOrder = 2;
    shardMesh.count = 0;
    scene.add(shardMesh);
    const shardM = new THREE.Matrix4(), shardS = new V();
    // The sound of glass shares one cue name; an implosion must never lose its turn to a tinkle.
    let glassAt = -1e9, owedX = 0, owedForce = 0;
    function glassCue(x: number, force: number, must: boolean) {
      const now = performance.now();
      if (now - glassAt < 112) {
        if (must && force > owedForce) { owedForce = force; owedX = x; }
        return;
      }
      glassAt = now;
      cue?.('glassCrack', x, force);
    }
    const puff = (at: THREE.Vector3, dir: THREE.Vector3, amount: number) => {
      if (calm) return;
      tmp.copy(dir).multiplyScalar(0.25);
      for (let i = Math.ceil(amount * (2 + bitCap / 90)); i > 0; i--) emit(DUST, at, tmp, 0.35);
    };

    // ---- marks on the walls where a cabinet struck ----
    const scuffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec2 iScuff; varying vec2 vUv; varying vec2 vScuff;
        void main(){ vUv = position.xy; vScuff = iScuff; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec2 vScuff;
        float h1(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031,.103,.0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
        void main(){
          // A corner dragged across paint: a short gouge, a grey rubbed streak, a few flakes.
          vec2 p = vUv;
          float s = vScuff.y * 40.;
          float streak = n2(vec2(p.x * 2. + s, p.y * 26.));
          float body = (1. - smoothstep(.2, 1., abs(p.x))) * (1. - smoothstep(.1, .9, abs(p.y) + .3 * (n2(p * 4. + s) - .5)));
          float gouge = smoothstep(.12, .04, abs(p.y + .2 * (n2(vec2(p.x * 3., s)) - .5))) * (1. - smoothstep(.1, .55, abs(p.x)));
          float a = body * smoothstep(.35, .75, streak) * .2 + gouge * .32;
          vec3 c = mix(vec3(.33, .3, .27), vec3(.12, .1, .08), gouge);
          gl_FragColor = vec4(c, vScuff.x * clamp(a, 0., 1.));
          #include <colorspace_fragment>
        }`,
    }), SCUFFS);
    const scuffData = new THREE.InstancedBufferAttribute(new Float32Array(SCUFFS * 2), 2).setUsage(THREE.DynamicDrawUsage);
    scuffs.geometry.setAttribute('iScuff', scuffData);
    scuffs.frustumCulled = false;
    scuffs.count = 0;
    scene.add(scuffs);
    const scuffPool = Array.from({ length: SCUFFS }, () => ({ age: 99, life: 0, m: new THREE.Matrix4(), seed: 0 }));
    let scuffNext = 0;
    function scuff(point: THREE.Vector3, normal: THREE.Vector3, slide: THREE.Vector3, power: number) {
      const s = scuffPool[scuffNext++ % SCUFFS];
      tan.copy(slide);
      if (tan.lengthSq() < 0.2) tan.randomDirection();
      tan.addScaledVector(normal, -tan.dot(normal));
      if (tan.lengthSq() < 1e-4) tan.set(normal.y, normal.z, normal.x);
      tan.normalize();
      bin.crossVectors(normal, tan);
      const long = 0.05 + 0.05 * power + Math.min(0.06, slide.length() * 0.015);
      s.m.makeBasis(tmp2.copy(tan).multiplyScalar(long), bin.multiplyScalar(0.03 + 0.03 * power), normal)
        .setPosition(tmp.copy(point).addScaledVector(normal, 0.002 + 0.0004 * (scuffNext % SCUFFS)));
      s.age = 0;
      s.life = 16 + random() * 8;
      s.seed = random();
    }

    // ---- soft shadows under a set that is off the stack ----
    const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float iFade; varying vec2 vUv; varying float vFade;
        void main(){ vUv = position.xy; vFade = iFade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vFade;
        void main(){
          vec2 d = max(abs(vUv) - .45, 0.);
          gl_FragColor = vec4(.05, .045, .04, vFade * (1. - smoothstep(0., .55, length(d))));
          #include <colorspace_fragment>
        }`,
    }), SETS - 1);
    const blobFade = new THREE.InstancedBufferAttribute(new Float32Array(SETS - 1), 1).setUsage(THREE.DynamicDrawUsage);
    blobs.geometry.setAttribute('iFade', blobFade);
    blobs.frustumCulled = false;
    blobs.renderOrder = 1;
    scene.add(blobs);
    const o = new THREE.Object3D();

    // ---- the hull: every corner of every set that is on the stack, in the body's frame ----
    const hull = new Float32Array(SETS * 8 * 3);
    let hullCount = 0;
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const { x, y, z } = direction;
      const len = Math.hypot(x, y, z) || 1;
      let best = -Infinity;
      for (let i = 0; i < hullCount; i++) best = Math.max(best, hull[i * 3] * x + hull[i * 3 + 1] * y + hull[i * 3 + 2] * z);
      // Corners that are level share the contact, so a face landing flat does not kick a spin.
      let sx = 0, sy = 0, sz = 0, sw = 0;
      const band = 0.02 * len;
      for (let i = 0; i < hullCount; i++) {
        const w = hull[i * 3] * x + hull[i * 3 + 1] * y + hull[i * 3 + 2] * z - best + band;
        if (w <= 0) continue;
        sx += hull[i * 3] * w; sy += hull[i * 3 + 1] * w; sz += hull[i * 3 + 2] * w; sw += w;
      }
      local.set(sx / sw, sy / sw, sz / sw);
    };
    function writeHull(body: { pos: THREE.Vector3; quat: THREE.Quaternion }) {
      hullCount = 0;
      qe.copy(body.quat).invert();
      for (let i = 0; i < SETS; i++) {
        const s = sim.sets[i], h = SET_HALF[i];
        if (i && s.state !== SEATED) continue;
        for (let k = 0; k < 8; k++) {
          tmp.set(k & 1 ? h.x : -h.x, k & 2 ? h.y : -h.y, k & 4 ? h.z : -h.z);
          if (i) tmp.applyQuaternion(s.q).add(s.p).sub(body.pos).applyQuaternion(qe);
          else tmp.add(SET_HOME[0]);
          hull[hullCount * 3] = tmp.x; hull[hullCount * 3 + 1] = tmp.y; hull[hullCount * 3 + 2] = tmp.z;
          hullCount++;
        }
      }
    }
    writeHull({ pos: new V(), quat: new THREE.Quaternion() });

    // ---- what a knock does to a picture ----
    const screenPoint = (i: number, out: THREE.Vector3) => {
      const s = SCREENS[i];
      return out.set(s.x, s.y, s.z + s.bulge).multiplyScalar(SCALE).applyQuaternion(sim.sets[i].q).add(sim.sets[i].p);
    };
    const plugged = (i: number) => i === 0 || sim.sets[i].state === SEATED;
    function powerOff(i: number, offFor: number) {
      const t = sets[i];
      if (t.power === ON || t.power === WARM) { t.power = COLLAPSE; t.clock = 0; cue?.('crtZap', sim.sets[i].p.x, 0.62); }
      t.offFor = offFor;
    }
    function powerOn(i: number) {
      const t = sets[i];
      // Nothing to light until the new tube is in.
      if (t.power === ON || sim.sets[i].dead || t.hole > 0) return;
      t.power = WARM; t.clock = 0; t.offFor = 0;
      t.dgIn = 0.32;
      t.rollV += (random() < 0.5 ? -1 : 1) * (1 + random());
    }
    /** Knock the tuner: after `delay` the picture blanks and comes back as something else. */
    function retune(i: number, delay: number) {
      const t = sets[i];
      if (t.jumpIn <= 0 && t.tuned > 0.9) t.jumpIn = delay;
    }
    function jolt(i: number, speed: number) {
      const t = sets[i];
      if (speed < 0.4 || sim.sets[i].dead) return;
      t.tear = Math.min(1, t.tear + speed * 0.3);
      t.hum = Math.min(1, t.hum + speed * 0.3);
      t.snow = Math.max(t.snow, Math.min(0.6, (speed - 0.6) * 0.25));
      t.chroma = Math.max(0, t.chroma - speed * 0.45);
      if (speed > 0.7) t.rollV += (random() < 0.5 ? -1 : 1) * Math.min(3.5, 0.6 + speed * 0.8) * (calm ? 0.3 : 1);
      if (speed > 1.3) retune(i, 0.02 + i * 0.075 + random() * 0.05);
      if (speed > 2) {
        t.purity = Math.min(1, t.purity + (speed - 1.4) * 0.4);
        (t.screenMat.uniforms.uMagPos.value as THREE.Vector2).set((random() - 0.5) * 1.3, (random() - 0.5) * 1.3);
        t.screenMat.uniforms.uMag.value.w = random();
        if (t.dgIn <= 0) t.dgIn = 1.3 + random() * 1.4;
      }
      if (speed > 2.3 && t.crackGoal < 0.25) {
        // Short of bursting, the faceplate cracks.
        t.crackGoal = Math.min(1, 0.4 + (speed - 2.3) * 0.4 + random() * 0.2);
        t.crackAge = 0;
        (t.screenMat.uniforms.uCrack.value as THREE.Vector4).set((random() - 0.5) * 1.1, (random() - 0.5) * 1.1, t.crack, random());
        const at = screenPoint(i, tmp);
        glassCue(at.x, 0.3, false);
        if (!calm) {
          fwd.set(0, 0, 1).applyQuaternion(sim.sets[i].q).multiplyScalar(0.9 + random()).add(sim.sets[i].v);
          for (let n = Math.ceil(5 * (0.5 + bitCap / 460)); n > 0; n--) emit(CHIP, at, fwd, 1.3);
        }
      }
    }

    // ---- the implosion ----
    const right = new V(), upv = new V(), at = new V(), vel = new V();
    let boom = 9;
    function throwSparks(i: number, count: number, power: number) {
      const s = sim.sets[i];
      fwd.set(0, 0, 1).applyQuaternion(s.q);
      for (let n = count; n > 0; n--) {
        vel.copy(fwd).multiplyScalar((0.8 + 2.4 * random()) * power).addScaledVector(s.v, 0.5);
        vel.y += 0.6 + random() * 1.4;
        emit(SPARK, at, vel, 1.9 * power);
      }
    }
    function burst(i: number, speed: number) {
      const t = sets[i], s = sim.sets[i], sc = SCREENS[i];
      const u = t.screenMat.uniforms;
      const power = Math.min(1, speed / 5);
      t.power = OFF; t.clock = 0; t.offFor = Infinity; t.bright = 0;
      t.flash = 1; t.hole = 1; t.heal = 0; t.heat = 1; t.smoke = 1; t.smokeOwed = 0;
      t.arc = 1; t.arcIn = 0.12 + random() * 0.3; t.arcs = plugged(i) ? 3 + Math.floor(random() * 4) : 0;
      t.jumpIn = t.blank = 0;
      const hx = (random() - 0.5) * 0.3, hy = (random() - 0.5) * 0.3;
      (u.uHoleAt.value as THREE.Vector2).set(hx, hy);
      u.uBreak.value.y = random();
      (u.uCrack.value as THREE.Vector4).set(hx, hy, 1, random());
      t.crack = t.crackGoal = 1; t.crackAge = 0;
      boom = 0;
      shake(1);
      screenPoint(i, at);
      glassCue(at.x, 0.62 + 0.38 * power, true);
      // Everything else on the stack feels it down the aerial lead.
      for (let j = 0, k = 0; j < SETS; j++) {
        if (j === i || sim.sets[j].dead) continue;
        const o = sets[j];
        o.tuned = 9;
        retune(j, 0.07 + 0.09 * k++ + random() * 0.04);
        o.tear = 1; o.chroma = 0; o.hum = 1;
        o.rollV += (random() < 0.5 ? -1 : 1) * (1.5 + 2 * random()) * (calm ? 0.3 : 1);
      }
      right.set(1, 0, 0).applyQuaternion(s.q);
      upv.set(0, 1, 0).applyQuaternion(s.q);
      fwd.set(0, 0, 1).applyQuaternion(s.q);
      const few = calm ? 0.35 : 1, big = [1, 0.86, 0.62][i];
      // The faceplate: most of it is thrown out of the front, some just drops from the rim.
      const pieces = Math.min(glass.state.cap, Math.ceil((26 + 20 * power) * (0.55 + 0.45 * AREA[i]) * few * (0.5 + glass.state.cap / 340)));
      for (let n = 0; n < pieces; n++) {
        const a = random() * Math.PI * 2, r = Math.sqrt(random()) * 0.9;
        const px = (hx * 0.5 + Math.cos(a) * r) * sc.a * SCALE, py = (hy * 0.5 + Math.sin(a) * r) * sc.b * SCALE;
        tmp.copy(at).addScaledVector(right, px).addScaledVector(upv, py);
        const out = random() < 0.25 ? 0.25 : 0.9 + 2.9 * random() * (0.6 + 0.4 * power);
        vel.copy(fwd).multiplyScalar(out).addScaledVector(right, Math.cos(a) * r * 1.6).addScaledVector(upv, Math.sin(a) * r * 1.6 + 0.5).addScaledVector(s.v, 0.6);
        glass.emit(tmp, vel, 0.35, (0.03 + 0.075 * random() * random()) * big * SCALE, 9 + random() * 5);
      }
      for (let n = Math.ceil(24 * few * (0.4 + bitCap / 460)); n > 0; n--) {
        vel.copy(fwd).multiplyScalar(0.6 + 2.2 * random()).addScaledVector(s.v, 0.6);
        emit(CHIP, at, vel, 1.5);
      }
      if (!calm) throwSparks(i, Math.ceil((14 + 16 * power) * (0.5 + bitCap / 920)), 1);
      // The first breath of it: phosphor dust and smoke.
      vel.copy(fwd).multiplyScalar(0.7).addScaledVector(s.v, 0.4);
      for (let n = calm ? 2 : 7; n > 0; n--) emit(n & 1 ? SMOKE : DUST, at, vel, 0.5);
    }
    /** A dead tube, every frame: it smokes, and now and then something inside arcs over. */
    function smoulder(i: number, dt: number) {
      const t = sets[i], s = sim.sets[i];
      t.heat *= Math.exp(-dt * 0.45);
      t.arc *= Math.exp(-dt * 16);
      t.smoke *= Math.exp(-dt * 0.42);
      screenPoint(i, at);
      t.smokeOwed += t.smoke * dt * (calm ? 4 : 20) * (0.5 + 0.5 * AREA[i]) * (0.4 + bitCap / 770);
      while (t.smokeOwed >= 1) {
        t.smokeOwed--;
        vel.set(0, 0, 0.16 + 0.2 * random()).applyQuaternion(s.q).addScaledVector(s.v, 0.5);
        vel.y += 0.1;
        tmp.copy(at).addScaledVector(tmp2.set(random() - 0.5, random() - 0.3, 0).applyQuaternion(s.q), SCREENS[i].a * SCALE);
        emit(SMOKE, tmp, vel, 0.07);
      }
      if (t.arcs <= 0 || !plugged(i)) return;
      t.arcIn -= dt;
      if (t.arcIn > 0) return;
      t.arcs--;
      t.arcIn = 0.2 + random() * 0.9;
      t.arc = calm ? 0.4 : 1;
      cue?.('crtZap', at.x, 0.3);
      if (!calm) throwSparks(i, 3 + Math.floor(random() * 5), 0.6);
    }

    const whip = new THREE.Vector2(), whipV = new THREE.Vector2(), lastV = new V();
    const glow = new V(), color = new THREE.Color(0.3, 0.26, 0.22);
    const bufferSize = new THREE.Vector2();
    const restPose = new THREE.Quaternion();
    const pullV = new V();
    let fieldClock = 0;

    return {
      object,
      color,
      glow,
      shadow: 0.95,
      shadowSize: 1.35,
      fixedUpdate({ dt, body }) {
        body.shapeSupport = support;
        simTime += dt;
        // It is bottom-heavy and wants to stand upright, facing out, turned a little to show its side.
        restPose.setFromEuler(euler.set(REST_PITCH, REST_YAW + (calm ? 0 : 0.1 * Math.sin(simTime * 0.21)), 0));
        qe.copy(body.quat).invert().premultiply(restPose);
        if (qe.w < 0) qe.set(-qe.x, -qe.y, -qe.z, -qe.w);
        const sn = Math.sqrt(Math.max(0, 1 - qe.w * qe.w));
        const ang = sn < 1e-5 ? 2 : (2 * Math.acos(Math.min(1, qe.w))) / sn;
        body.spin.x += (11 * qe.x * ang - 2.9 * body.spin.x) * dt;
        body.spin.y += (11 * qe.y * ang - 2.9 * body.spin.y) * dt;
        body.spin.z += (11 * qe.z * ang - 2.9 * body.spin.z) * dt;
        sim.step(dt, body.pos, body.quat, half);
        // A set swinging on its cable drags the console about.
        pullV.copy(sim.pull).clampLength(0, 0.2);
        body.vel.add(pullV);
        sim.pull.set(0, 0, 0);
        writeHull(body);
      },
      update({ dt, time, body, quality, reducedMotion }) {
        calm = reducedMotion;
        uTime.value = time;
        // The snow changes at the field rate, not the display's.
        fieldClock += dt * (reducedMotion ? 8 : 50);
        uFrame.value = Math.floor(fieldClock) % 4096;
        bitCap = Math.min(maxBits, BITS[quality]);
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const hx = Math.min(0.95, Math.max(0.58, half.x * 0.5));
        shared.uLightH.value.set(hx, 0.56);

        // ---- what happened ----
        for (const hit of body.hits) {
          if (hit.speed < 0.5) continue;
          sim.knock(hit.normal, hit.speed, hit.tangent);
          shake(Math.min(0.85, hit.speed * 0.15));
          jolt(0, hit.speed);
          for (let i = 1; i < SETS; i++) if (sim.sets[i].state === SEATED) jolt(i, hit.speed * (0.7 + random() * 0.3));
          if (hit.speed > 1.3) puff(tmp.copy(hit.point).addScaledVector(hit.normal, 0.05), hit.normal, Math.min(1, hit.speed / 4));
          if (hit.speed > 2.4) scuff(hit.point, hit.normal, hit.tangent, Math.min(1, hit.speed / 5));
        }
        for (let e = 0; e < sim.state.eventCount; e++) {
          const ev = sim.events[e], i = ev.set;
          const power = Math.min(1, ev.speed / 5);
          if (ev.kind === 'loose') {
            // Its plug comes out of the back of the console.
            powerOff(i, Infinity);
            puff(sim.sets[i].p, tmp2.set(0, 1, 0), 0.5);
          } else if (ev.kind === 'implode') {
            burst(i, ev.speed);
          } else if (ev.kind === 'renew') {
            // The new tube: glass closes over the hole from the rim in.
            sets[i].heal = 1;
            sets[i].crackGoal = 0;
          } else if (ev.kind === 'seat') {
            cue?.('crtClunk', ev.point.x, 0.45);
            powerOn(i);
            puff(tmp.copy(sim.sets[i].p).addScaledVector(tmp2.set(0, 1, 0).applyQuaternion(sim.sets[i].q), -SET_HALF[i].y), tmp2.set(0, 0.3, 0), 0.5);
          } else {
            if (ev.front) continue; // the open front: nothing to see or hear there
            cue?.('crtClunk', ev.point.x, 0.25 + 0.75 * power);
            jolt(i, ev.speed * (ev.kind === 'knock' ? 0.8 : 1));
            if (ev.kind === 'knock') jolt(0, ev.speed * 0.4);
            shake(Math.min(0.45, ev.speed * 0.07));
            if (ev.speed > 1.2) puff(tmp.copy(ev.point).addScaledVector(ev.normal, 0.04), ev.normal, power);
            if (ev.kind === 'clunk' && ev.speed > 1.8) scuff(ev.point, ev.normal, sim.sets[i].v, power);
          }
        }
        sim.state.eventCount = 0;

        // ---- pose the sets ----
        for (let i = 1; i < SETS; i++) {
          const s = sim.sets[i], t = sets[i];
          t.mesh.matrix.compose(s.p, s.q, o.scale.setScalar(SCALE));
          t.mesh.matrixWorldNeedsUpdate = true;
          const above = sets[i - 1].caseMat.uniforms.uAbove.value as THREE.Vector3;
          above.z += ((s.state === SEATED ? 1 : 0) - above.z) * Math.min(1, dt * 6);
          // Its shadow on the floor, when it is down there.
          const height = s.p.y + half.y - SET_HALF[i].y;
          o.position.set(s.p.x, 0.004 - half.y, s.p.z);
          o.rotation.set(-Math.PI / 2, 0, 0);
          o.scale.set(SET_HALF[i].x * 1.5 + height * 0.2, SET_HALF[i].z * 1.5 + height * 0.2, 1);
          o.updateMatrix();
          blobs.setMatrixAt(i - 1, o.matrix);
          blobFade.setX(i - 1, s.state === SEATED ? 0 : 0.55 * Math.exp(-Math.max(0, height) * 2.2));
        }
        blobs.instanceMatrix.needsUpdate = blobFade.needsUpdate = true;
        writeCables();
        // The aerial whips about after the portable.
        const top = sim.sets[2];
        tmp.subVectors(top.v, lastV).multiplyScalar(1 / Math.max(dt, 1e-3)).clampLength(0, 60);
        lastV.copy(top.v);
        tmp.applyQuaternion(qe.copy(top.q).invert());
        whipV.x += (-260 * whip.x - 3.2 * whipV.x - tmp.x * 0.05) * dt;
        whipV.y += (-260 * whip.y - 3.2 * whipV.y - tmp.z * 0.05) * dt;
        whip.addScaledVector(whipV, dt).clampLength(0, 0.6);
        (sets[2].caseMat.uniforms.uWhip.value as THREE.Vector2).copy(whip).multiplyScalar(ANTENNA_LENGTH);

        // ---- the tubes ----
        glow.set(0, 0, 0);
        let brightest = 0, flashing = 0;
        const shook = Math.min(1.5, sim.state.shake) * (reducedMotion ? 0.25 : 1);
        for (let i = 0; i < SETS; i++) {
          const t = sets[i], u = t.screenMat.uniforms;
          t.clock += dt;
          if (sim.sets[i].dead) smoulder(i, dt);
          else if (t.hole > 0) {
            t.hole = Math.max(0, t.hole - dt / 1.2);
            t.crack = Math.min(t.crack, t.hole);
            if (t.hole <= 0) { t.heal = 0; t.crack = 0; t.arc = t.heat = 0; if (plugged(i)) powerOn(i); }
          }
          // The tuner, knocked: blank, then the next station in a burst of snow.
          if (t.jumpIn > 0) {
            t.jumpIn -= dt;
            if (t.jumpIn <= 0 && !sim.sets[i].dead) {
              t.chan = (t.chan + 1 + Math.floor(random() * (CHANNELS - 1))) % CHANNELS;
              t.blank = 1; t.snow = 0.75; t.chroma = 0; t.tuned = 0;
              if (t.power === ON) cue?.('crtZap', sim.sets[i].p.x, 0.16);
            }
          }
          t.tuned += dt;
          t.blank = Math.max(0, t.blank - dt / 0.09);
          // Shaken, nothing holds: the frame rolls, lines tear, a band of noise climbs, colour goes.
          if (shook > 0.1) {
            t.rollV += t.dir * (shook - 0.1) * 11 * dt;
            t.tear = Math.max(t.tear, Math.min(1, shook * 0.6));
            if (random() < dt * shook * 1.5) t.dir = -t.dir;
          }
          t.track += (Math.min(1, shook * 1.4) - t.track) * Math.min(1, dt * 5);
          t.chroma += ((shook > 0.45 ? 0.15 : 1) - t.chroma) * Math.min(1, dt * 2.4);
          if (t.power === ON) {
            t.w = t.h = 1; t.warm = 1;
            t.flicker += ((reducedMotion ? 1 : 0.94 + random() * 0.1) - t.flicker) * Math.min(1, dt * 20);
            t.bright = t.flicker;
          } else if (t.power === COLLAPSE) {
            // The scan coils die before the gun does: a line, a dot, an afterglow.
            const c = t.clock;
            t.h = 1 + (0.014 - 1) * THREE.MathUtils.smoothstep(c, 0, 0.13);
            t.w = 1 + (0.022 - 1) * THREE.MathUtils.smoothstep(c, 0.2, 0.4);
            t.bright = c < 0.4 ? 1 : Math.exp(-(c - 0.4) * 1.7);
            if (c > 3) { t.power = OFF; t.clock = 0; }
          } else if (t.power === OFF) {
            t.bright = 0;
          } else {
            const c = t.clock;
            t.w = THREE.MathUtils.smoothstep(c, 0.12, 0.5) * (1 + 0.07 * Math.exp(-c * 3) * Math.sin(c * 22));
            t.h = THREE.MathUtils.smoothstep(c, 0.2, 0.75) * (1 + 0.09 * Math.exp(-c * 2.4) * Math.sin(c * 17));
            t.w = Math.max(t.w, 0.022); t.h = Math.max(t.h, 0.014);
            t.bright = Math.pow(THREE.MathUtils.smoothstep(c, 0.1, 2.3), 1.6);
            t.warm = THREE.MathUtils.smoothstep(c, 0.4, 2.8);
            t.snow = Math.max(t.snow, 0.7 * (1 - THREE.MathUtils.smoothstep(c, 0.3, 1.4)));
            if (c > 2.8) { t.power = ON; t.clock = 0; }
          }
          if ((t.power === OFF || t.power === COLLAPSE) && t.offFor !== Infinity) {
            t.offFor -= dt;
            if (t.offFor <= 0 && t.clock > 0.5) powerOn(i);
          }
          // Vertical hold: knocked, the frame rolls until it catches again. One set never quite holds.
          t.slipIn -= dt;
          if (t.slipIn <= 0 && !reducedMotion) {
            t.slipIn = i === 1 ? 3.5 + random() * 5 : 9 + random() * 14;
            t.rollV += (random() < 0.3 ? -1 : 1) * (0.7 + random() * 0.9);
          }
          t.roll += t.rollV * dt;
          t.rollV *= Math.exp(-dt * 0.8);
          if (Math.abs(t.rollV) < 0.45) {
            const lock = Math.round(t.roll);
            t.roll += (lock - t.roll) * Math.min(1, dt * 9);
            t.rollV *= Math.exp(-dt * 5);
            if (Math.abs(t.roll - lock) < 1e-3) t.roll = 0;
          }
          t.tear *= Math.exp(-dt * 4);
          t.hum += ((i === 1 ? 0.25 : 0.08) - t.hum) * Math.min(1, dt * 1.4);
          const baseSnow = t.chan === 0 ? 1 : i === 2 ? 0.16 : 0.05;
          t.snow += (baseSnow - t.snow) * Math.min(1, dt * 9);
          // The degauss coil: a thump, the picture swims in colour, and the stain is gone.
          if (t.dgIn > 0 && t.power !== OFF && t.power !== COLLAPSE) {
            t.dgIn -= dt;
            if (t.dgIn <= 0) { t.dgT = 0; cue?.('crtZap', sim.sets[i].p.x, 0.55 + 0.3 * t.purity); }
          }
          t.dgT += dt;
          t.dg = t.dgT < 1.6 ? Math.exp(-t.dgT * 3) * (1 - Math.exp(-t.dgT * 45)) * (reducedMotion ? 0.35 : 1) : 0;
          if (t.dgT < 1.6) t.purity *= Math.exp(-dt * 4);
          // Cracked glass stays cracked a good while, then (this is not a real room) knits.
          t.crackAge += dt;
          if (sim.sets[i].dead) t.crackAge = 0;
          if (t.crackAge > 11) t.crackGoal = 0;
          t.crack += (t.crackGoal - t.crack) * Math.min(1, dt * (t.crackGoal > t.crack ? 26 : 0.9));
          if (t.crackGoal === 0 && t.crack < 0.004) t.crack = 0;
          t.flash *= Math.exp(-dt * 11);

          u.uChan.value = t.chan;
          (u.uSig2.value as THREE.Vector4).set(t.blank, t.chroma, t.track, 0);
          const br = u.uBreak.value as THREE.Vector4;
          br.x = t.hole; br.z = t.arc; br.w = t.heat;
          u.uHeal.value = t.heal;
          (u.uPower.value as THREE.Vector4).set(t.w, t.h, t.bright, t.warm);
          (u.uSig.value as THREE.Vector4).set(t.roll - Math.floor(t.roll), t.tear, t.snow, t.hum);
          const mag = u.uMag.value as THREE.Vector4;
          mag.x = t.dg; mag.y = t.dgT; mag.z = t.purity;
          u.uCrack.value.z = t.crack;
          u.uFlash.value = t.flash * (reducedMotion ? 0.3 : 1);
          const m = MEAN[t.chan];
          let level = t.bright * (1 - t.blank) * (t.chan === 0 ? 1 : 1 - 0.3 * t.snow) * Math.min(3, 1 / Math.sqrt(Math.max(t.w * t.h, 0.01))) * (t.w * t.h < 0.5 ? 0.35 : 1);
          // Snow has no steady level: the room flickers with it.
          if (!reducedMotion) level *= 1 + (t.snow > 0.5 ? 0.55 : 0.1) * (random() - 0.5);
          t.mean.set(m[0], m[1], m[2]).lerp(tmp.set(0.42, 0.42, 0.44), Math.min(1, t.snow));
          if (i !== 2) t.mean.lerp(tmp.setScalar(0.3 * t.mean.x + 0.59 * t.mean.y + 0.11 * t.mean.z), 1 - t.chroma);
          if (i === 2) t.mean.setScalar(0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2]).multiply(tmp.set(0.8, 0.9, 1.05));
          (u.uMean.value as THREE.Vector3).copy(t.mean);
          const cu = t.caseMat.uniforms;
          (cu.uScreenCol.value as THREE.Vector3).copy(t.mean).multiplyScalar(level).addScalar(t.arc * 0.5);
          (t.haloMat.uniforms.uCol.value as THREE.Vector3).copy(t.mean).multiplyScalar(level * 1.1).addScalar(t.flash * 1.6 + t.arc * 0.5);
          flashing += (t.flash * 4 + t.arc * 0.5) * (0.5 + 0.5 * AREA[i]);
          cu.uWarm.value = t.power === ON ? 1 : t.power === WARM ? t.warm : Math.max(0, cu.uWarm.value - dt * 0.5);
          cu.uFlash.value = t.flash * 0.25;
          const area = AREA[i] * level;
          // What reaches the walls is the colour of the picture, more than its grey.
          const grey = 0.3 * t.mean.x + 0.59 * t.mean.y + 0.11 * t.mean.z;
          glow.x += Math.max(0, grey + (t.mean.x - grey) * 1.8) * area * THROW;
          glow.y += Math.max(0, grey + (t.mean.y - grey) * 1.8) * area * THROW;
          glow.z += Math.max(0, grey + (t.mean.z - grey) * 1.8) * area * THROW;
          if (area > brightest) { brightest = area; tmp2.copy(t.mean); }
        }
        // The room takes the colour of whichever tube is throwing the most light.
        color.setRGB(0.24 + 0.55 * brightest * tmp2.x, 0.2 + 0.55 * brightest * tmp2.y, 0.17 + 0.55 * brightest * tmp2.z);
        uTube.value.copy(glow).multiplyScalar(0.12);
        // A tube going is a flashbulb; after it the room is darker than it was, until the eye catches up.
        boom += dt;
        const dip = boom < 2.5 ? 0.32 * THREE.MathUtils.smoothstep(boom, 0.05, 0.13) * Math.exp(-Math.max(0, boom - 0.13) * 2.6) : 0;
        glow.addScalar(flashing * (reducedMotion ? 0.25 : 1) - dip * (reducedMotion ? 0.4 : 1));
        if (owedForce > 0 && performance.now() - glassAt >= 112) {
          glassAt = performance.now();
          cue?.('glassCrack', owedX, owedForce);
          owedForce = 0;
        }

        // ---- scuffs fade ----
        let n = 0;
        for (const s of scuffPool) {
          if (s.age >= s.life) continue;
          s.age += dt;
          scuffs.setMatrixAt(n, s.m);
          scuffData.setXY(n++, Math.min(1, s.age * 20) * (1 - THREE.MathUtils.smoothstep(s.age, s.life - 5, s.life)), s.seed);
        }
        scuffs.count = n;
        scuffs.instanceMatrix.needsUpdate = scuffData.needsUpdate = true;

        // ---- glass, sparks, dust ----
        const P = bitPos.array as Float32Array, Lk = bitLook.array as Float32Array, D = bitData.array as Float32Array;
        const SP = sparkPos.array as Float32Array, SV = sparkVel.array as Float32Array, SL = sparkLook.array as Float32Array;
        let live = 0, lit = 0;
        const floor = -half.y;
        for (const b of pool) {
          if (b.age >= b.life) continue;
          b.age += dt;
          if (!b.rest) {
            if (b.kind === DUST) {
              b.v.multiplyScalar(Math.exp(-dt * 2.6));
              b.v.y += 0.05 * dt;
            } else if (b.kind === SMOKE) {
              // It rolls out of the hole, then climbs, curling.
              b.v.multiplyScalar(Math.exp(-dt * 1.5));
              b.v.y += 0.5 * dt;
              b.v.x += Math.sin(b.age * 2.6 + b.seed * 40) * 0.35 * dt;
              b.v.z += Math.cos(b.age * 2.1 + b.seed * 23) * 0.2 * dt;
            } else {
              b.v.y -= (b.kind === SPARK ? 6.5 : 9.4) * dt;
              if (b.kind === SPARK) b.v.multiplyScalar(Math.exp(-dt * 1.2));
            }
            b.p.addScaledVector(b.v, dt);
            for (const a of ['x', 'z'] as const) {
              const lim = half[a] - 0.008;
              if (Math.abs(b.p[a]) < lim) continue;
              b.p[a] = Math.sign(b.p[a]) * lim;
              b.v[a] *= -0.35;
            }
            if (b.p.y > half.y - 0.008) { b.p.y = half.y - 0.008; b.v.y *= -0.2; }
            if (b.p.y < floor + 0.006) {
              b.p.y = floor + 0.006;
              if (b.kind < DUST && Math.abs(b.v.y) > 0.7) {
                // Glass skitters; a spark bounces once and dies.
                b.v.y *= b.kind === CHIP ? -0.32 : -0.45; b.v.x *= 0.6; b.v.z *= 0.6;
              } else if (b.kind === CHIP) { b.rest = true; b.v.set(0, 0, 0); } else b.v.y = 0;
            }
          }
          const f = b.age / b.life;
          if (b.kind === SPARK) {
            if (lit >= SPARKS) continue;
            const heat = 1 - f * f;
            SP[lit * 3] = b.p.x; SP[lit * 3 + 1] = b.p.y; SP[lit * 3 + 2] = b.p.z;
            SV[lit * 3] = b.v.x; SV[lit * 3 + 1] = b.v.y; SV[lit * 3 + 2] = b.v.z;
            SL[lit * 2] = heat; SL[lit * 2 + 1] = b.size * (0.6 + 0.4 * heat);
            lit++;
            continue;
          }
          if (live >= maxBits) continue;
          const k = live * 4;
          P[live * 3] = b.p.x; P[live * 3 + 1] = b.p.y; P[live * 3 + 2] = b.p.z;
          let size = b.size;
          if (b.kind === CHIP) {
            const fade = 1 - THREE.MathUtils.smoothstep(b.age, b.life - 2, b.life);
            // Lying on the floor it catches the panel now and then.
            const glint = b.rest ? 0.6 + 0.8 * Math.max(0, Math.sin(time * (1 + b.seed * 2) + b.seed * 40)) ** 6 : 0.7 + 0.9 * Math.abs(Math.sin(b.age * 23 + b.seed * 9));
            Lk[k] = 0.62 * glint; Lk[k + 1] = 0.74 * glint; Lk[k + 2] = 0.7 * glint; Lk[k + 3] = 0.9 * fade;
          } else if (b.kind === SMOKE) {
            // Dark as it leaves, thinning to grey.
            size *= 0.5 + 2.8 * f;
            const g = 0.16 + 0.3 * f;
            Lk[k] = g; Lk[k + 1] = g * 0.97; Lk[k + 2] = g * 0.93; Lk[k + 3] = 0.27 * Math.min(1, b.age * 5) * (1 - f) * (1 - f);
          } else {
            size *= 0.5 + 1.6 * f;
            Lk[k] = 0.7; Lk[k + 1] = 0.68; Lk[k + 2] = 0.64; Lk[k + 3] = 0.2 * Math.min(1, b.age * 14) * (1 - f) * (1 - f);
          }
          D[live * 3] = size; D[live * 3 + 1] = b.kind; D[live * 3 + 2] = b.seed;
          live++;
        }
        bitGeo.setDrawRange(0, live);
        bitPos.needsUpdate = bitLook.needsUpdate = bitData.needsUpdate = true;
        sparkGeo.instanceCount = lit;
        sparkPos.needsUpdate = sparkVel.needsUpdate = sparkLook.needsUpdate = true;

        // ---- the big pieces ----
        glass.state.cap = Math.min(maxShards, SHARDS[quality]);
        let landed = 0, hardest = 0;
        for (let n = Math.max(1, Math.min(5, Math.ceil(dt * 120))), h = dt / n; n > 0; n--) {
          glass.step(h, half);
          landed += glass.state.landed;
          hardest = Math.max(hardest, glass.state.hardest);
        }
        // Each one that lands rings on the floor.
        if (landed) glassCue(glass.state.x, Math.min(0.45, 0.1 + 0.05 * hardest + 0.04 * landed), false);
        let shown = 0;
        for (const g of glass.shards) {
          if (g.age >= g.life) continue;
          const grow = Math.min(1, g.age * 30 + 0.3);
          shardMesh.setMatrixAt(shown, shardM.compose(g.p, g.q, shardS.set(g.sx * grow, g.sy * grow, 1)));
          shardLook.setXY(shown++, g.seed, Math.min(1, (g.life - g.age) / 1.6));
        }
        shardMesh.count = shown;
        shardMesh.instanceMatrix.needsUpdate = shardLook.needsUpdate = true;
      },
      resize() {
        for (const s of scuffPool) s.age = 99;
        for (const b of pool) b.age = 99;
        glass.clear();
        scuffs.count = shardMesh.count = 0;
        sparkGeo.instanceCount = 0;
        bitGeo.setDrawRange(0, 0);
      },
      dispose() {
        for (const m of [sets[1].mesh, sets[2].mesh, cables, plug, bits, sparks, shardMesh, scuffs, blobs]) m.removeFromParent();
        for (const g of [...geometries, scuffs.geometry, blobs.geometry, shardMesh.geometry]) g.dispose();
        for (const m of [...materials, scuffs.material, blobs.material, shardMat]) (m as THREE.Material).dispose();
        scuffs.dispose();
        shardMesh.dispose();
        blobs.dispose();
      },
    };
  },
} satisfies SkinDef;
