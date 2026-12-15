// An octopus. The model, its baked colour / normal / roughness maps and its skin weights come
// from Blender (scripts/blender/octopus.py -> octopus.glb); everything that moves is done here.
//
// The body is the head. Eight arms are particle chains with muscle (octoSim.ts) that drive the
// rig's bones directly: they trail when it is thrown, take hold of any wall they touch with
// their suckers and have to tear free, one pop at a time. Pressed against a wall it blanches to
// match the room; struck hard it flushes dark and inks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { armRest, ARMS, JOINTS, octoSim, type OctoSim } from './octoSim';
import type { SkinDef } from './types';
import modelUrl from './octopus.glb?url';

const SCALE = 0.74; // one arm length, room units
const HEAD_R = 0.2; // the head, and the mantle behind it, are what the body collides with
const MANTLE_R = 0.15;
const MANTLE_SOFT = 0.19; // drawn radius of the mantle: it squashes between the two
const MANTLE = new THREE.Vector3(0, 0.27, 0.13); // the mantle bone, model space
const INK = 260;
const MARKS = 48;

export default {
  id: 'octopus',
  label: 'Octopus',
  order: 7,
  create({ feel, half, scene, shake, cue, renderer }) {
    Object.assign(feel, {
      mass: 1.5, grabResponse: 1.15, posFreq: 1.9, posDamp: 0.62, rotFreq: 1.3, rotDamp: 0.6,
      restitution: 0.06, wallFriction: 0.15, jellyFreq: 9, jellyDamp: 0.4, stretch: 0.03,
      squash: 0.5, maxStrain: 0.22,
    });
    const random = Math.random;
    const V = THREE.Vector3;
    const object = new THREE.Group(); // the animal is skinned in world space; nothing rides the body's matrix
    const flip = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), Math.PI); // face the glass
    const flipM = new THREE.Matrix4().makeRotationFromQuaternion(flip).scale(new V(SCALE, SCALE, SCALE));
    const facing = new THREE.Quaternion();
    const uniforms = { uCamo: { value: 0 }, uFlush: { value: 0 } };
    let sim: OctoSim | undefined;
    let mesh: THREE.SkinnedMesh | undefined;
    let material: THREE.MeshPhysicalMaterial | undefined;
    const bones: THREE.Bone[] = [];
    const kinds: { arm: number; joint: number }[] = []; // arm -1 = head, -2 = mantle
    const boneIndex = new Int16Array(ARMS * JOINTS).fill(-1);
    let disposed = false, seeded = false, simTime = random() * 30, calm = false;
    const toDispose: { dispose(): void }[] = [];

    new GLTFLoader().load(modelUrl, (gltf) => {
      let source: THREE.SkinnedMesh | undefined;
      gltf.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) source = o as THREE.SkinnedMesh; });
      if (!source) { console.error('Soft Cube: octopus.glb has no skinned mesh'); return; }
      const from = source.material as THREE.MeshStandardMaterial;
      toDispose.push(source.geometry, from);
      for (const t of [from.map, from.normalMap, from.roughnessMap]) if (t) toDispose.push(t);
      if (disposed) { for (const d of toDispose) d.dispose(); return; }
      material = new THREE.MeshPhysicalMaterial({
        map: from.map, normalMap: from.normalMap, roughnessMap: from.roughnessMap,
        roughness: 1, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.22,
        sheen: 0.4, sheenColor: new THREE.Color(0.9, 0.5, 0.4), sheenRoughness: 0.5, envMapIntensity: 1.25,
      });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace('void main() {', 'uniform float uCamo;\nuniform float uFlush;\nvoid main() {')
          .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
            // Chromatophores: blanch to the room, or flush dark with anger.
            float octoLuma = dot(diffuseColor.rgb, vec3(.3, .55, .15));
            vec3 pale = mix(vec3(.74, .72, .69), vec3(.96, .94, .9), smoothstep(.02, .3, octoLuma));
            diffuseColor.rgb = mix(diffuseColor.rgb, pale, uCamo * .8);
            diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .16, .2), uFlush);`);
      };
      toDispose.push(material);
      // Our own bones, in the skin's joint order: they are posed in world space every frame,
      // so they hang off nothing.
      const rest = new V();
      const inverses: THREE.Matrix4[] = [];
      for (const b of source.skeleton.bones) {
        const m = /^arm(\d+)_(\d+)$/.exec(b.name);
        const kind = m ? { arm: +m[1], joint: +m[2] } : { arm: b.name === 'mantle' ? -2 : -1, joint: 0 };
        if (kind.arm >= 0) { armRest(kind.arm, kind.joint, rest); boneIndex[kind.arm * JOINTS + kind.joint] = bones.length; }
        else if (kind.arm === -2) rest.copy(MANTLE);
        else rest.set(0, 0, 0);
        kinds.push(kind);
        bones.push(new THREE.Bone());
        inverses.push(new THREE.Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z));
      }
      mesh = new THREE.SkinnedMesh(source.geometry, material);
      mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      sim = octoSim(SCALE, random);
    }, undefined, (err) => console.error('Soft Cube: could not load the octopus', err));

    // ---- ink: a cloud that hangs, spreads and thins ----
    const inkPos = new THREE.BufferAttribute(new Float32Array(INK * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const inkLook = new THREE.BufferAttribute(new Float32Array(INK * 2), 2).setUsage(THREE.DynamicDrawUsage); // size, alpha
    const inkGeo = new THREE.BufferGeometry();
    inkGeo.setAttribute('position', inkPos);
    inkGeo.setAttribute('aLook', inkLook);
    inkGeo.setDrawRange(0, 0);
    const uHeight = { value: 1 };
    const ink = new THREE.Points(inkGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute vec2 aLook; uniform float uHeight; varying float vAlpha;
        void main(){
          vAlpha = aLook.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = aLook.x * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float d = dot(p, p);
          gl_FragColor = vec4(.012, .01, .03, vAlpha * exp(-d * 3.2) * (1. - smoothstep(.7, 1., d)));
          #include <colorspace_fragment>
        }`,
    }));
    ink.frustumCulled = false;
    ink.renderOrder = 3;
    scene.add(ink);
    const puffs = Array.from({ length: INK }, () => ({ p: new V(), v: new V(), age: 99, life: 0, size: 0 }));
    let puffNext = 0;

    // ---- sucker marks: wet rings where an arm had hold ----
    const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float iFade; varying vec2 vUv; varying float vFade;
        void main(){ vUv = position.xy; vFade = iFade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vFade;
        void main(){
          float r = length(vUv);
          float ring = smoothstep(.5, .66, r) * (1. - smoothstep(.82, 1., r));
          float cup = (1. - smoothstep(.0, .5, r)) * .25;
          gl_FragColor = vec4(.34, .36, .4, vFade * (ring * .5 + cup));
          #include <colorspace_fragment>
        }`,
    }), MARKS);
    const markFade = new THREE.InstancedBufferAttribute(new Float32Array(MARKS), 1).setUsage(THREE.DynamicDrawUsage);
    marks.geometry.setAttribute('iFade', markFade);
    marks.frustumCulled = false;
    marks.count = 0;
    scene.add(marks);
    const markPool = Array.from({ length: MARKS }, () => ({ age: 99, m: new THREE.Matrix4() }));
    let markNext = 0;

    const tmp = new V(), tan = new V(), prevT = new V(), bin = new V(), sv = new V();
    const qj = new THREE.Quaternion(), dq = new THREE.Quaternion();
    const mantlePos = new V(), mantleVel = new V(), mantleGoal = new V();
    const bufferSize = new THREE.Vector2();
    let mantleSet = false, camo = 0, flush = 0, pressed = 0, inkCool = 0;
    // Two spheres: the head, and the mantle slung above and behind it (body space, so flipped).
    const mantleLocal = MANTLE.clone().multiplyScalar(SCALE).applyQuaternion(flip);
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      const n = 1 / (direction.length() || 1);
      const viaMantle = mantleLocal.dot(direction) * n + MANTLE_R;
      if (viaMantle > HEAD_R) local.copy(direction).multiplyScalar(MANTLE_R * n).add(mantleLocal);
      else local.copy(direction).multiplyScalar(HEAD_R * n);
    };
    const squashM = new THREE.Matrix4(), ZERO = new V();

    function squirt(at: THREE.Vector3, away: THREE.Vector3, amount: number) {
      for (let i = Math.ceil(INK * 0.6 * amount); i > 0; i--) {
        const b = puffs[puffNext++ % INK];
        b.age = 0;
        b.life = 2.6 + random() * 2.6;
        b.size = 0.07 + random() * 0.12;
        b.p.copy(at).addScaledVector(tmp.randomDirection(), 0.05 * random());
        b.v.copy(away).multiplyScalar(0.5 + random() * 1.4).addScaledVector(tmp.randomDirection(), 0.25 + random() * 0.7);
      }
    }
    function ring(point: THREE.Vector3, normal: THREE.Vector3, size: number) {
      // A short row of cups, as the arm lay.
      tan.randomDirection().addScaledVector(normal, -tan.dot(normal)).normalize();
      bin.crossVectors(normal, tan);
      const n = 2 + Math.floor(random() * 3);
      for (let i = 0; i < n; i++) {
        const m = markPool[markNext++ % MARKS];
        const r = size * (1 - i * 0.14);
        tmp.copy(point).addScaledVector(tan, (i - (n - 1) / 2) * size * 2.1).addScaledVector(bin, (i % 2 ? 0.5 : -0.5) * size)
          .addScaledVector(normal, 0.002);
        m.m.makeBasis(sv.copy(tan).multiplyScalar(r), prevT.copy(bin).multiplyScalar(r), normal).setPosition(tmp);
        m.age = 0;
      }
    }

    return {
      object,
      color: new THREE.Color(0.42, 0.14, 0.1),
      shadow: 0.55,
      shadowSize: 0.6,
      fixedUpdate({ dt, body }) {
        body.shapeSupport = support;
        if (!sim) return;
        facing.copy(body.quat).multiply(flip);
        if (!seeded) { sim.reset(body.pos, facing); seeded = true; }
        simTime += dt;
        sim.step(dt, body.pos, facing, simTime, half, calm);
        // Arms with a hold on the wall haul the body back toward it.
        body.vel.add(tmp.copy(sim.pull).clampLength(0, 0.35));
        if (sim.state.gripping) body.vel.multiplyScalar(1 - Math.min(0.5, sim.state.gripping * 0.012));
        sim.pull.set(0, 0, 0);
      },
      update({ dt, time, body, reducedMotion }) {
        calm = reducedMotion;
        if (!sim || !mesh) return;
        facing.copy(body.quat).multiply(flip);
        if (!seeded) { sim.reset(body.pos, facing); seeded = true; }
        const { p, events, state } = sim;

        // ---- what happened ----
        inkCool -= dt;
        let hardest = 0;
        for (const hit of body.hits) {
          hardest = Math.max(hardest, hit.speed);
          if (hit.speed < 0.8) continue;
          state.alarm = Math.min(1, state.alarm + hit.speed * 0.3);
          shake(Math.min(0.6, hit.speed * 0.1));
          if (hit.speed > 2.1 && inkCool <= 0 && !reducedMotion) {
            inkCool = 2.5;
            squirt(body.pos, hit.normal, Math.min(1, hit.speed / 5));
            cue?.('ink', body.pos.x, Math.min(1, hit.speed / 5));
          }
        }
        flush = Math.min(1, flush + hardest * 0.22);
        for (let i = 0; i < state.eventCount; i++) {
          const e = events[i];
          if (e.kind === 'slap') cue?.('wetSlap', e.point.x, Math.min(1, e.speed / 5));
          else if (e.kind === 'grip') cue?.('wetSlap', e.point.x, 0.18);
          else {
            cue?.('sucker', e.point.x, 0.4 + 0.6 * Math.min(1, e.speed));
            if (!reducedMotion) ring(e.point, e.normal, SCALE * (0.016 + random() * 0.012));
          }
        }
        state.eventCount = 0;

        // ---- colour: blanch against a wall, flush when struck ----
        let touching = false;
        for (const c of body.contactList) if (c.touching && !c.front) touching = true;
        pressed = touching || state.gripping > 1 ? pressed + dt : 0;
        const camoGoal = pressed > 0.35 ? 1 : 0;
        camo += (camoGoal - camo) * (1 - Math.exp(-dt * (camoGoal ? 2.2 : 0.9)));
        flush *= Math.exp(-dt * 0.9);
        uniforms.uCamo.value = camo * (1 - flush);
        uniforms.uFlush.value = flush;

        // ---- head and mantle ----
        for (let i = 0; i < bones.length; i++) {
          const k = kinds[i], bone = bones[i];
          if (k.arm === -1) bone.matrixWorld.copy(body.matrix).multiply(flipM);
        }
        // The mantle is a bag of water: it follows late, leans away from the motion and breathes.
        mantleGoal.copy(MANTLE).multiplyScalar(SCALE).applyQuaternion(facing).add(body.pos);
        if (!mantleSet) { mantlePos.copy(mantleGoal); mantleSet = true; }
        const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
        for (let s = 0; s < steps; s++) {
          mantleVel.addScaledVector(tmp.subVectors(mantleGoal, mantlePos), 260 * h).multiplyScalar(Math.exp(-h * 13));
          mantlePos.addScaledVector(mantleVel, h);
        }
        // It may lag and lean, never stretch: keep it at its own distance from the head.
        tmp.subVectors(mantlePos, body.pos);
        const reach = MANTLE.length() * SCALE;
        mantlePos.copy(body.pos).addScaledVector(tmp.normalize(), reach);
        // Against a wall it flattens and spreads instead of passing through.
        sv.set(1, 1, 1);
        for (const ax of ['x', 'y', 'z'] as const) {
          const lim = half[ax] - MANTLE_SOFT * 0.5;
          if (Math.abs(mantlePos[ax]) > lim) { mantlePos[ax] = Math.sign(mantlePos[ax]) * lim; mantleVel[ax] = 0; }
          const gap = (half[ax] - Math.abs(mantlePos[ax])) / MANTLE_SOFT;
          if (gap < 1) sv[ax] = Math.max(0.5, gap);
        }
        const spread = 1 / Math.sqrt(sv.x * sv.y * sv.z);
        squashM.makeScale(sv.x === 1 ? spread : sv.x, sv.y === 1 ? spread : sv.y, sv.z === 1 ? spread : sv.z);
        tan.copy(MANTLE).normalize().applyQuaternion(facing);
        prevT.subVectors(mantlePos, body.pos).normalize();
        qj.setFromUnitVectors(tan, prevT).multiply(facing);
        const breath = 1 + (reducedMotion ? 0.015 : 0.05) * Math.sin(time * 2.3);
        // ---- arms: each joint carries a frame down the chain ----
        for (let i = 0; i < bones.length; i++) {
          const k = kinds[i], bone = bones[i];
          if (k.arm === -2) {
            bone.matrixWorld.compose(ZERO, qj, sv.set(SCALE * breath, SCALE * (2 - breath), SCALE * breath))
              .premultiply(squashM).setPosition(mantlePos);
          }
        }
        for (let a = 0; a < ARMS; a++) {
          prevT.copy(sim.dir[a]).applyQuaternion(facing);
          dq.copy(facing);
          for (let j = 0; j < JOINTS; j++) {
            const i0 = (a * JOINTS + Math.max(0, j - 1)) * 3, i1 = (a * JOINTS + Math.min(JOINTS - 1, j + 1)) * 3;
            tan.set(p[i1] - p[i0], p[i1 + 1] - p[i0 + 1], p[i1 + 2] - p[i0 + 2]);
            const span = tan.length();
            if (span > 1e-6) tan.multiplyScalar(1 / span); else tan.copy(prevT);
            dq.premultiply(qj.setFromUnitVectors(prevT, tan));
            prevT.copy(tan);
            const bi = boneIndex[a * JOINTS + j];
            if (bi < 0) continue;
            const i = (a * JOINTS + j) * 3;
            // A stretched arm thins; a bunched one thickens.
            const along = THREE.MathUtils.clamp(span / (sim.seg * (j === 0 || j === JOINTS - 1 ? 1 : 2)), 0.6, 1.9);
            const thick = 1 / Math.sqrt(along);
            bones[bi].matrixWorld.compose(tmp.set(p[i], p[i + 1], p[i + 2]), dq, sv.set(SCALE * thick, SCALE * thick, SCALE * thick));
          }
        }

        // ---- ink ----
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const P = inkPos.array as Float32Array, Lk = inkLook.array as Float32Array;
        let n = 0;
        for (const b of puffs) {
          if (b.age >= b.life) continue;
          b.age += dt;
          b.v.multiplyScalar(Math.exp(-dt * 2.4));
          b.v.y -= 0.12 * dt;
          b.p.addScaledVector(b.v, dt);
          for (const ax of ['x', 'y', 'z'] as const) b.p[ax] = THREE.MathUtils.clamp(b.p[ax], -half[ax] + 0.03, half[ax] - 0.03);
          const f = b.age / b.life;
          P[n * 3] = b.p.x; P[n * 3 + 1] = b.p.y; P[n * 3 + 2] = b.p.z;
          Lk[n * 2] = b.size * (1 + 3.2 * Math.sqrt(f));
          Lk[n * 2 + 1] = 0.42 * Math.min(1, b.age * 14) * (1 - f) * (1 - f);
          n++;
        }
        inkGeo.setDrawRange(0, n);
        inkPos.needsUpdate = inkLook.needsUpdate = true;

        // ---- sucker marks dry off ----
        n = 0;
        for (const m of markPool) {
          if (m.age >= 7) continue;
          m.age += dt;
          marks.setMatrixAt(n, m.m);
          markFade.setX(n++, Math.min(1, m.age * 20) * (1 - THREE.MathUtils.smoothstep(m.age, 3.5, 7)));
        }
        marks.count = n;
        marks.instanceMatrix.needsUpdate = markFade.needsUpdate = true;
      },
      resize() {
        sim?.releaseAll();
        for (const m of markPool) m.age = 99;
        for (const b of puffs) b.age = 99;
        marks.count = 0;
        inkGeo.setDrawRange(0, 0);
      },
      dispose() {
        disposed = true;
        mesh?.removeFromParent();
        mesh?.skeleton.dispose();
        ink.removeFromParent();
        marks.removeFromParent();
        for (const d of toDispose) d.dispose();
        inkGeo.dispose();
        (ink.material as THREE.Material).dispose();
        marks.geometry.dispose();
        (marks.material as THREE.Material).dispose();
        marks.dispose();
      },
    };
  },
} satisfies SkinDef;
