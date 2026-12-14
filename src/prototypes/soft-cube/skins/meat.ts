// Meat: a raw bone-in rib steak, a tomahawk. The model, its baked colour / normal / roughness
// maps and its skin weights come from Blender (scripts/blender/meat.py -> meat.glb); everything
// that moves is done here.
//
// The body is the bone and the firm flesh along it: rigid, heavy, swung like a club. The rest of
// the slab is a lattice of dead weight (meatSim.ts) that drives the rig's bones: it droops, lags
// the hand, slaps flat against a wall, sticks there and peels off. Every slap leaves blood on the
// wall, which runs and dries; hard hits throw juice; left alone long enough, it draws flies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HANDLE_FROM, meatRest, meatSim, meatSupport, NODE_R, NX, NY, type MeatSim } from './meatSim';
import type { Skin, SkinDef } from './types';
import modelUrl from './meat.glb?url';

const SCALE = 1.3;
const TILT = 0.75; // the cut hangs from its bone at a slant, handle up
const N = NX * NY;
const AXES = ['x', 'y', 'z'] as const;
const NOISE = /* glsl */ `
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1.)), f.x), f.y);
  }
  float fb(vec2 p){ return n2(p) * .55 + n2(p * 2.1 + 7.) * .3 + n2(p * 4.3 + 3.) * .15; }`;

export default {
  id: 'meat',
  label: 'Meat',
  order: 11,
  create({ feel, half, scene, shake, cue, renderer, quality, size, reducedMotion: calmAtStart }) {
    Object.assign(feel, {
      mass: 2.2, grabResponse: 1.25, posFreq: 1.7, posDamp: 0.8, rotFreq: 1.5, rotDamp: 0.75,
      restitution: 0.02, wallFriction: 0.9, jellyFreq: 10, jellyDamp: 0.6, stretch: 0, squash: 0.04,
      maxStrain: 0.03, adhesion: 0.3, adhesionStretch: 0.22, adhesionDwell: 0.3,
    });
    const random = Math.random;
    const V = THREE.Vector3;
    const SMEARS = [40, 60, 76][quality], DROPS = [28, 60, 90][quality], FLIES = [3, 5, 6][quality];
    const object = new THREE.Group(); // the cut is skinned in world space; nothing rides the body's matrix
    const tilt = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), TILT);
    const tiltInv = tilt.clone().invert();
    const frame = new THREE.Quaternion();
    const sim: MeatSim = meatSim(SCALE, random);
    const hull = meatSupport(SCALE);
    const hullDir = new V();
    const support = (direction: THREE.Vector3, local: THREE.Vector3) => {
      hull(hullDir.copy(direction).applyQuaternion(tiltInv), local);
      local.applyQuaternion(tilt);
    };
    let mesh: THREE.SkinnedMesh | undefined;
    let material: THREE.MeshPhysicalMaterial | undefined;
    const bones: THREE.Bone[] = [];
    const boneNode: number[] = []; // lattice node of each bone, -1 for the rib
    let disposed = false, seeded = false;
    const toDispose: { dispose(): void }[] = [];

    // What each node's rest neighbourhood looks like, inverted: a bone's matrix is then
    // (how its neighbourhood lies now) x (that), so the flesh shears and stretches with the lattice.
    const restInv: THREE.Matrix4[] = [];
    const ra = new V(), rb = new V(), ru = new V(), rv = new V(), rn = new V();
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        ru.subVectors(meatRest(Math.min(NX - 1, i + 1), j, ra), meatRest(Math.max(0, i - 1), j, rb));
        rv.subVectors(meatRest(i, Math.min(NY - 1, j + 1), ra), meatRest(i, Math.max(0, j - 1), rb));
        rn.crossVectors(ru, rv).normalize();
        restInv.push(new THREE.Matrix4().makeBasis(ru, rv, rn).invert());
      }
    }
    const nodeN = new Float32Array(N * 3); // each node's face normal, world, for the flies

    new GLTFLoader().load(modelUrl, (gltf) => {
      let source: THREE.SkinnedMesh | undefined;
      gltf.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) source = o as THREE.SkinnedMesh; });
      if (!source) { console.error('Soft Cube: meat.glb has no skinned mesh'); return; }
      const from = source.material as THREE.MeshStandardMaterial;
      toDispose.push(source.geometry, from);
      for (const t of [from.map, from.normalMap, from.roughnessMap]) if (t) toDispose.push(t);
      if (disposed) { for (const d of toDispose) d.dispose(); return; }
      material = new THREE.MeshPhysicalMaterial({
        map: from.map, normalMap: from.normalMap, roughnessMap: from.roughnessMap, aoMap: from.roughnessMap,
        aoMapIntensity: 0.7, color: new THREE.Color(0.86, 0.8, 0.8), roughness: 1, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.1,
        sheen: 0.08, sheenColor: new THREE.Color(0.9, 0.45, 0.35), sheenRoughness: 0.55, envMapIntensity: 1,
      });
      material.normalScale.copy(from.normalScale).multiplyScalar(1.25);
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
            // The map's blue channel says what this is: 1 muscle, .5 fat, 0 bone.
            float meatKind = texture2D( roughnessMap, vRoughnessMapUv ).b;
            float meatMuscle = smoothstep(.6, .92, meatKind);
            float meatBone = 1. - smoothstep(.06, .3, meatKind);`)
          .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
            // Light gets into flesh and comes back out red: brightest where the surface turns
            // away from the eye, and on the side the ceiling lamp does not reach.
            vec3 meatEye = normalize(vViewPosition);
            float meatRim = pow(1. - saturate(dot(normal, meatEye)), 2.3);
            vec3 meatUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
            float meatUnder = saturate(.3 - .7 * dot(normal, meatUp));
            vec3 meatTint = mix(vec3(1., .62, .36), vec3(1., .1, .07), meatMuscle) * (1. - meatBone);
            totalEmissiveRadiance += diffuseColor.rgb * meatTint * (meatRim * .45 + meatUnder * .2) * mix(.45, 1., meatMuscle);`)
          .replace('#include <lights_physical_fragment>', /* glsl */ `#include <lights_physical_fragment>
            // Muscle is wet, fat is waxy, bone is dry.
            #ifdef USE_CLEARCOAT
              material.clearcoat *= mix(.3, 1., meatMuscle) * (1. - .8 * meatBone);
              material.clearcoatRoughness = mix(.36, .13, meatMuscle);
            #endif`);
      };
      toDispose.push(material);
      // Our own bones, in the skin's joint order: posed in world space every frame.
      const rest = new V();
      const inverses: THREE.Matrix4[] = [];
      for (const b of source.skeleton.bones) {
        const m = /^n(\d+)_(\d+)$/.exec(b.name);
        if (m) { meatRest(+m[1], +m[2], rest).setZ(0); boneNode.push(+m[2] * NX + +m[1]); }
        else { rest.set(0, 0, 0); boneNode.push(-1); }
        bones.push(new THREE.Bone());
        inverses.push(new THREE.Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z));
      }
      mesh = new THREE.SkinnedMesh(source.geometry, material);
      mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }, undefined, (err) => console.error('Soft Cube: could not load the meat', err));

    // ---- blood on the room: smears where it slapped, drips that run from them, spots of juice ----
    const stains = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 iStain; // fade, seed, dry, kind (0 smear, 1 drip, 2 spot)
        attribute float iLong; // a drip's length over its width
        varying vec2 vUv; varying vec4 vStain; varying float vLong;
        void main(){ vUv = position.xy; vStain = iStain; vLong = iLong;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vStain; varying float vLong;
        ${NOISE}
        void main(){
          vec2 p = vUv; float seed = vStain.y, a, thick;
          if (vStain.w < .5) {
            // A smear: a wet print of the flesh, dragged out along +x into streaks.
            float n = fb(p * 2.3 + seed * 17.);
            float print = 1. - smoothstep(.3, .78, length(p * vec2(1.02, 1.3)) + (n - .5) * .75);
            float drag = smoothstep(-.3, .85, p.x);
            float streak = smoothstep(.3, .62, n2(vec2(p.x * 1.4 + seed * 9., p.y * 11. + seed * 5.)));
            print *= mix(1., streak, drag);
            float gaps = smoothstep(.2, .5, fb(p * 6. + seed * 3.));      // where the fat touched, less blood
            float spat = smoothstep(.8, .88, n2(p * 8. + seed * 31.)) * (1. - smoothstep(.55, .98, length(p)));
            a = max(print * mix(.55, 1., gaps), spat * .85);
            thick = print * n * 1.5;
          } else if (vStain.w < 1.5) {
            // A drip: a bead at the bottom, a thinning trail above it.
            float y = (p.y + 1.) * vLong;                                 // up from the bead, in widths
            float bead = 1. - smoothstep(.5, .82, length(vec2(p.x, min(y, .85) - .85)));
            float sway = .1 * sin(y * .7 + seed * 40.) + .06 * sin(y * 1.9 + seed * 12.);
            float trail = (1. - smoothstep(.16, .36, abs(p.x + sway))) * (1. - smoothstep(.9, 1., p.y));
            trail *= mix(.75, .35, smoothstep(2., 2. * vLong, y)) * (.7 + .3 * n2(vec2(y * 1.3, seed * 7.)));
            a = y < .85 ? bead : max(trail, bead * step(y, 1.4));
            thick = y < 1.4 ? .9 : .35;
          } else {
            float n = fb(p * 2.6 + seed * 23.);
            a = 1. - smoothstep(.42, .86, length(p) + (n - .5) * .6);
            thick = a * .8;
          }
          float dry = vStain.z;
          thick = clamp(thick, 0., 1.);
          vec3 wet = mix(vec3(.44, .035, .04), vec3(.25, .006, .012), thick);
          vec3 dried = mix(vec3(.27, .07, .045), vec3(.09, .01, .008), thick);
          gl_FragColor = vec4(mix(wet, dried, dry), vStain.x * a * mix(.93, .78, dry));
          #include <colorspace_fragment>
        }`,
    }), SMEARS);
    const stainData = new THREE.InstancedBufferAttribute(new Float32Array(SMEARS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const stainLong = new THREE.InstancedBufferAttribute(new Float32Array(SMEARS), 1).setUsage(THREE.DynamicDrawUsage);
    stains.geometry.setAttribute('iStain', stainData);
    stains.geometry.setAttribute('iLong', stainLong);
    stains.frustumCulled = false;
    stains.count = 0;
    stains.renderOrder = 1;
    scene.add(stains);
    const stainPool = Array.from({ length: SMEARS }, (_, k) => ({
      kind: 0, age: 999, life: 0, seed: 0, m: new THREE.Matrix4(), lift: 0.002 + 0.00025 * k,
      top: new V(), nrm: new V(), side: new V(), len: 0, max: 0, rate: 0, wide: 0,
    }));
    let stainNext = 0;

    // ---- juice flung off a hard hit ----
    const dropPos = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const dropSize = new THREE.BufferAttribute(new Float32Array(DROPS), 1).setUsage(THREE.DynamicDrawUsage);
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', dropPos);
    dropGeo.setAttribute('aSize', dropSize);
    dropGeo.setDrawRange(0, 0);
    const uHeight = { value: 1 };
    const drops = new THREE.Points(dropGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute float aSize; uniform float uHeight;
        void main(){
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(1.5, aSize * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float d = dot(p, p);
          float shine = 1. - smoothstep(.0, .16, length(p - vec2(-.3, -.35)));
          gl_FragColor = vec4(mix(vec3(.36, .012, .02), vec3(.95, .7, .65), shine * .7), 1. - smoothstep(.6, 1., d));
          #include <colorspace_fragment>
        }`,
    }));
    drops.frustumCulled = false;
    drops.renderOrder = 3;
    scene.add(drops);
    const dropPool = Array.from({ length: DROPS }, () => ({ p: new V(), v: new V(), live: false, size: 0 }));
    let dropNext = 0;

    // ---- flies ----
    const flyPos = new THREE.BufferAttribute(new Float32Array(FLIES * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const flyLook = new THREE.BufferAttribute(new Float32Array(FLIES * 3), 3).setUsage(THREE.DynamicDrawUsage); // alpha, flying, turn
    const flyGeo = new THREE.BufferGeometry();
    flyGeo.setAttribute('position', flyPos);
    flyGeo.setAttribute('aLook', flyLook);
    flyGeo.setDrawRange(0, 0);
    const flyMesh = new THREE.Points(flyGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHeight },
      vertexShader: /* glsl */ `
        attribute vec3 aLook; uniform float uHeight; varying vec3 vLook;
        void main(){
          vLook = aLook;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_PointSize = max(3., .062 * projectionMatrix[1][1] * uHeight * .5 / gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vLook;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.;
          float c = cos(vLook.z), s = sin(vLook.z);
          p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
          float body = 1. - smoothstep(.75, 1., length(p * vec2(4.6, 2.6)));
          // Wings: folded back along the body when it sits, a grey blur when it flies.
          vec2 w = vec2(abs(p.x), p.y);
          float folded = (1. - smoothstep(.7, 1., length((w - vec2(.12, .16)) * vec2(5.5, 2.8)))) * .35;
          float blur = (1. - smoothstep(.3, 1., length((w - vec2(.4, -.02)) * vec2(2., 3.4)))) * .28;
          float wing = mix(folded, blur, vLook.y);
          float a = max(body, wing);
          gl_FragColor = vec4(mix(vec3(.5, .52, .55), vec3(.02, .025, .03), body), a * vLook.x);
          #include <colorspace_fragment>
        }`,
    }));
    flyMesh.frustumCulled = false;
    flyMesh.renderOrder = 4;
    scene.add(flyMesh);
    // state: 0 away, 1 coming in, 2 sitting, 3 scattering
    const flies = Array.from({ length: FLIES }, () => ({
      p: new V(), v: new V(), state: 0, node: NX, t: 0, phase: random() * 40, ox: 0, oy: 0, turn: 0, alpha: 0,
    }));
    let still = 0;

    const tmp = new V(), tan = new V(), bin = new V(), u = new V(), v = new V(), nrm = new V(), goal = new V();
    const one = new V(1, 1, 1);
    const bufferSize = new THREE.Vector2();
    const bounds = new V();
    let calm = calmAtStart;

    /** A new stain slot (the oldest is overwritten). */
    function stain(kind: number, life: number) {
      const s = stainPool[stainNext++ % SMEARS];
      s.kind = kind; s.age = 0; s.life = life; s.seed = random();
      return s;
    }
    /** Keep a mark of half-size `r` on its wall: not round a corner, never onto the glass. */
    function onWall(point: THREE.Vector3, normal: THREE.Vector3, r: number) {
      for (const ax of AXES) {
        if (normal[ax] !== 0) continue;
        const lim = Math.max(0, half[ax] - r * 0.7);
        point[ax] = THREE.MathUtils.clamp(point[ax], -lim, lim);
      }
    }
    function drip(from: THREE.Vector3, normal: THREE.Vector3, wide: number, reach: number) {
      const room = from.y + half.y - 0.02;
      if (room < 0.06) return;
      const s = stain(1, 46 + random() * 20);
      s.top.copy(from); s.nrm.copy(normal);
      s.side.set(normal.z, 0, -normal.x); // across the wall
      s.wide = wide; s.len = wide * 2.2; s.max = Math.min(room, reach); s.rate = 0.07 + random() * 0.16;
    }
    function smear(point: THREE.Vector3, normal: THREE.Vector3, slide: THREE.Vector3, size: number, strength: number) {
      if (normal.z < -0.5) return; // the glass
      tan.copy(slide).addScaledVector(normal, -slide.dot(normal));
      const sliding = tan.length();
      if (sliding > 0.25) tan.multiplyScalar(1 / sliding);
      else tan.randomDirection().addScaledVector(normal, -tan.dot(normal)).normalize();
      bin.crossVectors(normal, tan);
      const long = size * (1 + Math.min(1.7, sliding * 0.4));
      const s = stain(0, 50 + random() * 25);
      tmp.copy(point).addScaledVector(tan, long * 0.35);
      onWall(tmp, normal, long);
      s.m.makeBasis(u.copy(tan).multiplyScalar(long), v.copy(bin).multiplyScalar(size), normal)
        .setPosition(tmp.addScaledVector(normal, s.lift));
      // On a wall, the wettest prints run.
      if (normal.y === 0 && strength > 0.3 && !calm) {
        for (let k = Math.round(strength * (1 + random() * 2.2)); k > 0; k--) {
          tmp.copy(point).addScaledVector(tan, (random() - 0.3) * long).addScaledVector(bin, (random() - 0.5) * size * 0.7);
          tmp.y -= size * 0.25;
          onWall(tmp, normal, 0.03);
          drip(tmp, normal, 0.011 + random() * 0.012 * (0.5 + strength), 0.12 + random() * random() * 0.9 * strength);
        }
      }
    }
    function spot(point: THREE.Vector3, normal: THREE.Vector3, size: number, stretch: number) {
      if (normal.z < -0.5) return;
      const s = stain(2, 40 + random() * 25);
      if (normal.y === 0) tan.set(0, 1, 0); // on a wall a spot is pulled down
      else tan.randomDirection().addScaledVector(normal, -tan.dot(normal)).normalize();
      bin.crossVectors(normal, tan);
      tmp.copy(point);
      onWall(tmp, normal, size * stretch);
      s.m.makeBasis(u.copy(bin).multiplyScalar(size), v.copy(tan).multiplyScalar(size * stretch), normal)
        .setPosition(tmp.addScaledVector(normal, s.lift));
    }
    function spray(at: THREE.Vector3, normal: THREE.Vector3, along: THREE.Vector3, amount: number) {
      for (let k = Math.ceil(DROPS * 0.3 * amount * (calm ? 0.4 : 1)); k > 0; k--) {
        const d = dropPool[dropNext++ % DROPS];
        d.live = true;
        d.size = 0.012 + random() * random() * 0.03;
        d.p.copy(at).addScaledVector(normal, 0.03).addScaledVector(tmp.randomDirection(), 0.06 * random());
        d.v.copy(normal).multiplyScalar(0.4 + random() * 1.9 * amount).addScaledVector(along, 0.25 + random() * 0.3)
          .addScaledVector(tmp.randomDirection(), 0.5 + random() * 1.6 * amount);
        d.v.y += 0.6 * random();
      }
    }

    const SHADOW = 0.56;
    const skin: Skin = {
      object,
      color: new THREE.Color(0.46, 0.09, 0.08),
      shadow: 0.7,
      shadowSize: SHADOW,
      fixedUpdate({ dt, body }) {
        body.shapeSupport = support;
        frame.copy(body.quat).multiply(tilt);
        if (!seeded) { sim.reset(body.pos, frame); seeded = true; }
        sim.step(dt, body.pos, frame, half);
        sim.applyPull(body.vel, body.spin);
      },
      update({ dt, time, body, reducedMotion }) {
        calm = reducedMotion;
        frame.copy(body.quat).multiply(tilt);
        if (!seeded) { sim.reset(body.pos, frame); seeded = true; }
        const { p, events, state, bulge } = sim;

        // The room shades a box where the cube would be. The bone can lie right against a wall,
        // so the box must shrink as it gets there or it prints a hard patch through the plaster.
        const e = body.matrix.elements;
        let fit = SHADOW;
        for (let ax = 0; ax < 3; ax++) {
          const spread = (Math.abs(e[ax]) + Math.abs(e[ax + 4]) + Math.abs(e[ax + 8])) * size * 0.5;
          const x = body.pos.getComponent(ax);
          const gap = half[AXES[ax]] - (ax === 2 ? -x : Math.abs(x)) - 0.012;
          fit = Math.min(fit, gap / spread);
        }
        fit = Math.max(0.04, fit);
        const was = skin.shadowSize ?? SHADOW;
        skin.shadowSize = fit < was ? fit : Math.min(fit, was + dt * 1.2);

        // ---- what happened ----
        let struck = false;
        for (const hit of body.hits) {
          if (hit.speed < 0.5) continue;
          struck = true;
          const s = Math.min(1, hit.speed / 5);
          tmp.copy(hit.localPoint).applyQuaternion(tiltInv);
          if (tmp.x > (HANDLE_FROM - 0.03) * SCALE) {
            // The bare bone: a knock, and the blow runs down into the flesh.
            cue?.('boneKnock', hit.point.x, 0.3 + 0.7 * s);
            shake(s * 0.4);
            sim.kick(body.pos, hit.speed * 0.35);
          } else {
            shake(s * 0.7);
            sim.kick(hit.point, hit.speed * 0.8);
            if (hit.speed > 0.9) smear(hit.point, hit.normal, hit.tangent, SCALE * (0.1 + 0.1 * s), s);
          }
          if (hit.speed > 2.1) spray(hit.point, hit.normal, hit.tangent, s);
        }
        for (let k = 0; k < state.eventCount; k++) {
          const e = events[k];
          if (e.kind === 'slap') {
            const s = Math.min(1, e.speed / 5);
            cue?.('meatSlap', e.point.x, 0.25 + 0.75 * s);
            if (e.speed > 1.5) smear(e.point, e.normal, e.slide, SCALE * (0.07 + 0.07 * s), s * 0.8);
            if (e.speed > 3.2) spray(e.point, e.normal, e.slide, s * 0.4);
          } else {
            cue?.('squelch', e.point.x, 0.35 + 0.65 * e.speed);
            if (random() < 0.45) spot(e.point, e.normal, SCALE * (0.035 + random() * 0.035), 1 + random() * 0.4);
          }
        }
        state.eventCount = 0;
        for (const c of body.contactList) {
          if (c.released && !c.front && c.stretch > 0.04) cue?.('squelch', c.anchor.x, 0.5 + 0.5 * c.stretchRatio);
        }

        // ---- pose the rig ----
        if (mesh) {
          for (let b = 0; b < bones.length; b++) {
            const n = boneNode[b], bone = bones[b];
            if (n < 0) { bone.matrixWorld.compose(body.pos, frame, one.setScalar(SCALE)); continue; }
            const i = n % NX, j = (n / NX) | 0, at = n * 3;
            const x1 = (j * NX + Math.min(NX - 1, i + 1)) * 3, x0 = (j * NX + Math.max(0, i - 1)) * 3;
            const y1 = (Math.min(NY - 1, j + 1) * NX + i) * 3, y0 = (Math.max(0, j - 1) * NX + i) * 3;
            u.set(p[x1] - p[x0], p[x1 + 1] - p[x0 + 1], p[x1 + 2] - p[x0 + 2]);
            v.set(p[y1] - p[y0], p[y1 + 1] - p[y0 + 1], p[y1 + 2] - p[y0 + 2]);
            nrm.crossVectors(u, v);
            const len = nrm.length();
            if (len > 1e-9) nrm.multiplyScalar(1 / len); else nrm.set(0, 0, -1).applyQuaternion(frame);
            nodeN[at] = nrm.x; nodeN[at + 1] = nrm.y; nodeN[at + 2] = nrm.z;
            // Thickness: it jiggles, and a wall flattens what is pressed against it.
            let thick = SCALE * (1 + bulge[n]);
            for (let ax = 0; ax < 3; ax++) {
              const gap = half[AXES[ax]] - Math.abs(p[at + ax]);
              const reach = Math.abs(nrm.getComponent(ax)) * NODE_R * thick * 0.96;
              if (reach > gap) thick *= Math.max(0.4, gap / reach);
            }
            bone.matrixWorld.makeBasis(u, v, nrm.multiplyScalar(thick)).multiply(restInv[n]).setPosition(p[at], p[at + 1], p[at + 2]);
          }
        }

        // ---- stains: prints dry, drips run ----
        const floor = -half.y;
        let count = 0;
        for (const s of stainPool) {
          if (s.age >= s.life) continue;
          s.age += dt;
          if (s.kind === 1) {
            if (s.len < s.max) {
              // It runs in fits and starts, slower as it loses blood to the wall.
              const fits = 0.35 + 0.65 * Math.max(0, Math.sin(s.age * (2 + s.seed * 3) + s.seed * 40));
              s.len = Math.min(s.max, s.top.y - floor - 0.004, s.len + s.rate * fits * Math.exp(-s.age * 0.16) * dt);
            }
            tmp.copy(s.top); tmp.y -= s.len * 0.5;
            s.m.makeBasis(u.copy(s.side).multiplyScalar(s.wide), v.set(0, s.len * 0.5, 0), s.nrm)
              .setPosition(tmp.addScaledVector(s.nrm, s.lift));
            stainLong.setX(count, s.len / s.wide);
          }
          stains.setMatrixAt(count, s.m);
          stainData.setXYZW(count++, Math.min(1, s.age * 14) * (1 - THREE.MathUtils.smoothstep(s.age, s.life - 8, s.life)),
            s.seed, THREE.MathUtils.smoothstep(s.age, 2.5, 22), s.kind);
        }
        stains.count = count;
        stains.instanceMatrix.needsUpdate = stainData.needsUpdate = stainLong.needsUpdate = true;

        // ---- juice in the air ----
        uHeight.value = renderer.getDrawingBufferSize(bufferSize).y;
        const DP = dropPos.array as Float32Array;
        count = 0;
        for (const d of dropPool) {
          if (!d.live) continue;
          d.v.y -= 7 * dt;
          d.p.addScaledVector(d.v, dt);
          for (let ax = 0; ax < 3; ax++) {
            const lim = half[AXES[ax]] - 0.004, x = d.p.getComponent(ax);
            if (Math.abs(x) < lim) continue;
            d.live = false;
            if (ax === 2 && x > 0) break; // the glass
            nrm.set(0, 0, 0).setComponent(ax, x > 0 ? -1 : 1);
            d.p.setComponent(ax, Math.sign(x) * half[AXES[ax]]);
            spot(d.p, nrm, d.size * (1.1 + random() * 1.3), ax === 1 ? 1 : 1.3 + random() * 1.2);
            if (ax !== 1 && d.size > 0.026 && !calm) drip(d.p, nrm, d.size * 0.42, 0.05 + random() * 0.25);
            break;
          }
          if (!d.live) continue;
          DP[count * 3] = d.p.x; DP[count * 3 + 1] = d.p.y; DP[count * 3 + 2] = d.p.z;
          dropSize.setX(count++, d.size);
        }
        dropGeo.setDrawRange(0, count);
        dropPos.needsUpdate = dropSize.needsUpdate = true;

        // ---- flies: they find it when it has lain still, and scatter when it moves ----
        const moving = struck || body.vel.lengthSq() > 0.2 || body.spin.lengthSq() > 1.4;
        still = moving ? 0 : still + dt;
        const wanted = reducedMotion ? Math.min(2, FLIES) : FLIES;
        bounds.copy(half).subScalar(0.03);
        const FP = flyPos.array as Float32Array;
        count = 0;
        for (let k = 0; k < FLIES; k++) {
          const f = flies[k];
          if (f.state === 0) {
            if (k >= wanted || still < 5 + k * 1.6 + (f.phase % 1) * 2) continue;
            f.state = 1;
            f.node = NX + Math.floor(random() * (N - NX));
            f.ox = (random() - 0.5) * 0.07; f.oy = (random() - 0.5) * 0.07;
            f.p.set((random() < 0.5 ? -1 : 1) * half.x * 0.9, half.y * (0.3 + 0.6 * random()), -half.z * (0.3 + 0.6 * random()));
            f.v.set(0, 0, 0);
            f.alpha = 0;
          }
          if (f.state === 1 || f.state === 2) {
            // Where it wants to be: on the side of the slab that faces the room.
            const at = f.node * 3;
            const side = nodeN[at + 2] < 0 ? -1 : 1;
            goal.set(p[at] + f.ox, p[at + 1] + f.oy, p[at + 2])
              .addScaledVector(nrm.set(nodeN[at], nodeN[at + 1], nodeN[at + 2]), side * (NODE_R * SCALE * (1 + bulge[f.node]) + 0.004));
            if (moving) {
              f.state = 3; f.t = 0;
              f.v.subVectors(f.p, body.pos).normalize().addScaledVector(tmp.randomDirection(), 0.8);
              f.v.y += 0.7;
              f.v.normalize().multiplyScalar(reducedMotion ? 1.1 : 2.2 + random());
            } else if (f.state === 1) {
              const wob = reducedMotion ? 0.5 : 2.4;
              f.v.addScaledVector(tmp.subVectors(goal, f.p), 10 * dt).multiplyScalar(Math.exp(-dt * 3.2));
              f.v.x += Math.sin(time * 13 + f.phase) * wob * dt;
              f.v.y += Math.cos(time * 11 + f.phase * 2) * wob * dt;
              f.v.z += Math.sin(time * 9 + f.phase * 3) * wob * dt;
              f.v.clampLength(0, reducedMotion ? 0.7 : 1.5);
              f.p.addScaledVector(f.v, dt);
              f.alpha = Math.min(1, f.alpha + dt * 2);
              f.turn = Math.atan2(f.v.x, f.v.y);
              if (f.p.distanceToSquared(goal) < 0.0012) { f.state = 2; f.t = 1 + random() * 4; }
            } else {
              f.p.copy(goal);
              f.t -= dt;
              if (f.t < 0) {
                // A short walk, or off to another part of it.
                f.t = 0.6 + random() * 3.5;
                f.turn += (random() - 0.5) * 2.5;
                if (random() < 0.3 && !reducedMotion) { f.state = 1; f.node = NX + Math.floor(random() * (N - NX)); }
                else { f.ox += Math.sin(f.turn) * 0.012; f.oy += Math.cos(f.turn) * 0.012; }
              }
            }
          }
          if (f.state === 3) {
            f.t += dt;
            f.v.x += Math.sin(time * 17 + f.phase) * 5 * dt;
            f.v.y += Math.cos(time * 14 + f.phase) * 4 * dt;
            f.p.addScaledVector(f.v, dt);
            f.turn = Math.atan2(f.v.x, f.v.y);
            f.alpha = Math.max(0, 1 - f.t / 1.2);
            if (f.alpha <= 0) { f.state = 0; continue; }
          }
          f.p.clamp(tmp.copy(bounds).negate(), bounds);
          FP[count * 3] = f.p.x; FP[count * 3 + 1] = f.p.y; FP[count * 3 + 2] = f.p.z;
          flyLook.setXYZ(count++, f.alpha, f.state === 2 ? 0 : 1, f.turn);
        }
        flyGeo.setDrawRange(0, count);
        flyPos.needsUpdate = flyLook.needsUpdate = true;
      },
      resize() {
        sim.releaseAll();
        for (const s of stainPool) s.age = 999;
        for (const d of dropPool) d.live = false;
        for (const f of flies) f.state = 0;
        still = 0;
        stains.count = 0;
        dropGeo.setDrawRange(0, 0);
        flyGeo.setDrawRange(0, 0);
      },
      dispose() {
        disposed = true;
        mesh?.removeFromParent();
        mesh?.skeleton.dispose();
        for (const o of [stains, drops, flyMesh]) o.removeFromParent();
        for (const d of toDispose) d.dispose();
        stains.geometry.dispose();
        (stains.material as THREE.Material).dispose();
        stains.dispose();
        dropGeo.dispose();
        (drops.material as THREE.Material).dispose();
        flyGeo.dispose();
        (flyMesh.material as THREE.Material).dispose();
      },
    };
    return skin;
  },
} satisfies SkinDef;
