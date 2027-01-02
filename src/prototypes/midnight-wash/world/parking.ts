import * as THREE from 'three';
import { makeCar, makeTraffic, type CarModel } from '../cars/cars';
import { Signature } from '../cars/signature';
import type { Leg } from '../core/leg';
import { clamp, Rng } from '../core/rng';
import type { PlaceId, TrafficCar } from '../core/types';
import { celMaterial, glowMaterial, NOISE, shadowMaterial, shared, worldMaterial } from '../paint/materials';
import { Glows, K, Mesher } from '../paint/mesher';
import { newCar } from '../sim/sim';
import { person } from './parking-people';
import { bay } from './parking/bay';
import { harbour } from './parking/harbour';
import { GAP, kit, ROW, S, SLANT, TALL, W, type Kit, type Pool, type Site } from './parking/kit';
import { noodles } from './parking/noodles';
import { shrine } from './parking/shrine';
import { tea } from './parking/tea';

/** A rest area at night, standing on its own at the world's origin. Show `root` instead of the road; call `update` after View.update has set the mood. */
export interface Parking {
  readonly root: THREE.Object3D; readonly place: Lot; /** The car it was made for: another of the same isn't parked beside it. */ readonly beside: string;
  /** A slow drift round the place, for behind the shop. Writes into and returns the same object. `aspect` below 1 frames it for a phone held upright. */
  camera(t: number, aspect: number): { position: THREE.Vector3; look: THREE.Vector3; fov: number };
  /** Where the player's car stands: put the car's root here. `heading` as in road space (0 looks down -Z). s and d are its place under the lamps: give them to CarModel.update. */
  readonly playerSpot: { position: THREE.Vector3; heading: number; s: number; d: number };
  /** Light from the player's own lamps, 0–1 each: on the ground ahead of it, off its glass, and behind it. Call after the car's update. */
  shine(you: CarModel, head: number, brake: number, reverse: number, eye: THREE.Vector3): void;
  update(dt: number): void;
  dispose(): void;
}

/** Somewhere to stand that isn't on a road. */
export type Lot = PlaceId | 'shrine';
/** One for each kind of road: a lot under the bridge, the noodle counter below the expressway, a tea house on the pass, a diner on the quay; and the shrine, which is up in the woods (world/shrine/). */
const SITES: Record<Lot, Site> = { shrine, bayshore: bay, inner: noodles, touge: tea, coast: harbour };

/** Lamps where the shader thinks they are. */
function posts(k: Kit): void {
  for (const x of [-GAP * 1.5, -GAP / 2, GAP / 2, GAP * 1.5]) for (const s of [-1, 1]) {
    const z = s * ROW, b = z - 1.4; k.round(W([0.2, 0.24, 0.25], K.STEEL), [[x, 0, b, 0.1], [x, TALL - 0.5, b, 0.06], [x, TALL + 0.25, b + 0.25, 0.05], [x, TALL + 0.4, b + 0.9, 0.04], [x, TALL + 0.2, z, 0.04]], 5);
    k.round(W([0.2, 0.24, 0.25], K.STEEL), [[x, TALL + 0.24, z, 0.05], [x, TALL, z, 0.28]], 8); k.box(W([1, 0.86, 0.6], K.PLAIN, 1), x, TALL - 0.1, z, 0.26, 0.12, 0.26, 0, true); k.g.add([x, TALL - 0.05, z], [1, 0.62, 0.3], 1.5, 1);
  }
}

/** Soak the pools of light into the vertex pigment. The night is blue, so lit pigment is pushed warm enough to beat it. */
function* soak(geo: THREE.BufferGeometry, pools: Pool[]): Generator<void, void> {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), t = geo.getAttribute('aTint'), info = geo.getAttribute('aInfo'), a = t.array as Uint8Array;
  for (let i = 0; i < p.count; i++) {
    if (i % 6000 === 5999) yield; if (info.getX(i) > 0.3) continue;
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let R = 1, G = 1, B = 1;
    for (const l of pools) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, r2 = dx * dx + dy * dy + dz * dz; if (r2 > 150) continue; const d = Math.sqrt(r2) || 1, k = Math.max(0.12, (n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / d + 0.15) / (1 + r2 / (l.r * l.r)) * (r2 > 90 ? (150 - r2) / 60 : 1); R += l.c[0] * k * 1.6; G += l.c[1] * k * 1.6; B += l.c[2] * k * 1.6; }
    a[i * 4] = Math.min(235, a[i * 4]! * R); a[i * 4 + 1] = Math.min(225, a[i * 4 + 1]! * G); a[i * 4 + 2] = Math.min(215, a[i * 4 + 2]! * B);
  }
}

export const quadGlows = (quad: THREE.PlaneGeometry, g: Glows): THREE.InstancedBufferGeometry => {
  const o = new THREE.InstancedBufferGeometry(); o.index = quad.index; o.setAttribute('position', quad.getAttribute('position'));
  o.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(g.at), 3)); o.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(g.color), 3)); o.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(g.size), 2)); return o;
};

const steamMaterial = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: /* glsl */ `in vec4 aPuff; uniform float uTime; out vec2 vQ; out float vA, vS;
void main() { float ph = floor(aPuff.w / 10.0) / 100.0, k = mod(aPuff.w, 10.0), t = fract(uTime * 0.13 + ph); vS = ph * 17.0 + floor(uTime * 0.13 + ph) * 3.0; vA = smoothstep(0.0, 0.18, t) * (1.0 - t) * (1.0 - t);
vec4 v = viewMatrix * modelMatrix * vec4(aPuff.xyz + vec3(sin(uTime * 0.5 + ph * 9.0) * 0.16 * t + t * 0.35, t * 1.25, 0.0) * k, 1.0); vQ = position.xy; v.xy += position.xy * (0.14 + 0.5 * t) * k; gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */ `precision highp float; in vec2 vQ; in float vA, vS; uniform float uTime; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
${NOISE}
void main() { float r = length(vQ), n = fbm(vQ * 1.7 + vec2(vS, vS * 0.7 - uTime * 0.25)); float a = smoothstep(0.42, 0.62, n + 0.36 - r * 0.62) * vA; oColor = vec4(vec3(0.62, 0.46, 0.34) * a * 0.55, 0.0); oGuide = vec4(0.0); }`,
});

/** The paints every rest area shares. Made once and kept: a shader made as you pull in would hold up the picture. Draw `sample` once before the night starts (Painter.warm shows it). */
export interface RestPaints { readonly sample: THREE.Object3D; readonly ground: THREE.ShaderMaterial; readonly lights: THREE.ShaderMaterial; readonly people: ReturnType<typeof celMaterial>; readonly shade: THREE.ShaderMaterial; readonly mist: THREE.ShaderMaterial; dispose(): void }
export function restPaints(): RestPaints {
  const all = { ground: worldMaterial(), lights: glowMaterial(), people: celMaterial(), shade: shadowMaterial(), mist: steamMaterial() }, sample = new THREE.Group(), O = new THREE.Vector3(0, -900, 0), quad = new THREE.PlaneGeometry(2, 2), m = new Mesher(O); m.use(W([1, 1, 1])).box(0, -900, 0, 0, 1, 1, 1);
  const g = new Glows(O), puff = new THREE.InstancedBufferGeometry(), box = m.build(); g.add([0, -900, 0], [0, 0, 0], 1, 1); puff.index = quad.index; puff.setAttribute('position', quad.getAttribute('position')); puff.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  const dots = quadGlows(quad, g), geos: THREE.BufferGeometry[] = [quad, box, dots, puff]; for (const [geo, mat] of [[box, all.ground], [dots, all.lights], [box, all.people], [quad, all.shade], [puff, all.mist]] as const) sample.add(new THREE.Mesh(geo, mat));
  const sign = new Signature('kuroda', 'hachi', [0.6, 0.7, 2], undefined); geos.push(sign.mesh.geometry); sample.add(sign.mesh); // somebody's van has a lamp of its own, and so does every rival
  sample.position.y = -900; sample.visible = false;
  return { ...all, sample, dispose() { for (const o of [...geos, ...Object.values(all), sign.mesh.material as THREE.Material]) o.dispose(); } };
}

const HEAD = [1, 0.86, 0.6] as const, RED = [1, 0.07, 0.04] as const, WHITE = [0.95, 0.95, 1] as const;
/** Vertices in the biggest of them, and some to spare. */
const ROOM = 460000;
/** Builds one a little at a time: every yield is a place where the rest may wait for the next frame. */
export function* makeParking(place: Lot, beside: string, paints: RestPaints): Generator<void, Parking> {
  const site = SITES[place], root = new THREE.Group(), O = new THREE.Vector3(), rng = new Rng(1996), quad = new THREE.PlaneGeometry(2, 2), geos: THREE.BufferGeometry[] = [quad];
  const own = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const m = new Mesher(O).reserve(ROOM), g = new Glows(O), k = kit(m, g, rng); yield* site.build(k); yield; if (site.lamps) posts(k); yield;
  const scene = own(new THREE.BufferGeometry()); for (const [name, a] of Object.entries(m.views())) { a.array = a.array.slice(); scene.setAttribute(name, a); yield; }
  yield* soak(scene, site.pools); const ground = new THREE.Mesh(scene, paints.ground); ground.frustumCulled = false;
  const lights = paints.lights, still = new THREE.Mesh(own(quadGlows(quad, g)), lights); still.frustumCulled = false; still.renderOrder = 5;
  const live = new Glows(O); site.live.make(live);
  const moving = own(quadGlows(quad, live)), flies = new THREE.Mesh(moving, lights), at = moving.getAttribute('aAt') as THREE.InstancedBufferAttribute; flies.frustumCulled = false; flies.renderOrder = 5; at.setUsage(THREE.DynamicDrawUsage);

  // Your own lamps: two in front, two red, two white for reversing.
  const lit = new Glows(O); for (let i = 0; i < 6; i++) lit.add([0, 1, 0], [0, 0, 0], i < 2 ? 0.34 : i < 4 ? 0.3 : 0.2, 1);
  const beams = own(quadGlows(quad, lit)), lamps = new THREE.Mesh(beams, lights), lampAt = beams.getAttribute('aAt') as THREE.InstancedBufferAttribute, lampC = beams.getAttribute('aColor') as THREE.InstancedBufferAttribute, lamp = new THREE.Vector3(); lamps.frustumCulled = false; lamps.renderOrder = 5; lamps.visible = false;

  yield;
  // People, flat as cels, each with something to do; all their shadows in one go.
  const P = new Mesher(O).reserve(60000), dark: [number, number, number][] = [], crowd: (() => void)[] = [];
  site.people((x, z, heading, o, y = 0.15) => { crowd.push(() => { P.near(S(x), z, 1); person(P, x, z, heading, { y, ...o }); }); if (!o.hidden) dark.push([x, y, z]); }, P);
  for (const make of crowd) { yield; make(); }
  yield;
  const people = new THREE.Mesh(own(P.build()), paints.people); people.frustumCulled = false; people.material.uniforms.uAt.value.set(GAP * 6.5, 0, 0);
  yield; const shade = paints.shade, flat = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)); for (const [x, y, z] of dark) { const s = new THREE.Mesh(flat, shade); s.position.set(x, y + 0.02, z); s.scale.set(1.35, 1, 1.35); s.renderOrder = 1; root.add(s); }

  const steam = new THREE.InstancedBufferGeometry(); own(steam); steam.index = quad.index; steam.setAttribute('position', quad.getAttribute('position'));
  { const puffs: number[] = []; for (const [x, y, z, size, n] of site.steam) for (let i = 0; i < n; i++) puffs.push(x, y, z, size + i / n / 100 + Math.floor((i / n) * 100) * 10); steam.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4)); }
  const vapour = new THREE.Mesh(steam, paints.mist); vapour.frustumCulled = false; vapour.renderOrder = 6;

  // Other people's cars. The road they think they're on is only the ground here.
  const lot = { at: () => ({ x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 10 }), place: (s: number, d: number, h: number, out: number[] = [0, 0, 0]) => { out[0] = s - GAP * 6.5; out[1] = h; out[2] = d; return out; }, spec: { twoWay: false, lanes: 2 }, length: 1e6, inTunnel: () => false } as unknown as Leg;
  const friends: CarModel[] = [], whose = site.friends.who.filter((c) => c.id !== beside);
  for (const [i, [x, z, turn]] of site.friends.at.entries()) { const look = whose[i]; if (!look) break; yield; const c = makeCar({ driver: null, ...look }); c.root.position.set(x, 0, z); c.root.rotation.set(0, -turn, 0); const s = newCar(lot, { bodyMax: 100 } as never); s.s = S(x); s.d = z; c.update(s, 0); friends.push(c); root.add(c.root); }
  yield;
  const traffic = makeTraffic(), parked = site.traffic.map(([kind, x, z, yaw, tint, length, width], i): TrafficCar => ({ id: 9000 + i, kind, tint, length, width, dir: 1, blinker: 0, braking: false, leg: lot, s: S(x), d: z, yaw, vs: 0, vd: 0, yawRate: 0, speed: 0 } as TrafficCar));
  traffic.update(parked, 0);
  root.add(ground, still, flies, lamps, people, vapour, traffic.root);
  yield;
  // Shadows, window glass, wheels, moths and steam: nobody would miss them in the wet ground.
  root.traverse((o) => { if (o.renderOrder === 1 || o === flies || o === vapour) o.layers.set(1); }); for (const c of friends) c.root.traverse((o) => { if (o.renderOrder === 5 || o instanceof THREE.InstancedMesh) o.layers.set(1); });

  const out = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 42 }, spot = { position: new THREE.Vector3(0, 0, 0), heading: SLANT, s: S(0), d: 0 };
  return {
    root, place, beside, playerSpot: spot,
    camera(t, aspect) { // on a phone the page covers the lower half (View shifts the picture up)
      const a = Math.sin(t * 0.045), b = Math.sin(t * 0.031 + 1), tall = aspect < 1, [x, y, z, X, Y, Z, fov] = tall ? site.camera.tall : site.camera.wide, k = tall ? 0.55 : 1;
      out.position.set(x + a * 0.9 * k, y + b * 0.18 * k, z + b * 0.4 * k); out.look.set(X + a * 0.5 * k, Y, Z); out.fov = fov; return out;
    },
    shine(you, head, brake, reverse, eye) {
      if (!(lamps.visible = head + brake + reverse > 0.01)) return; const a = -you.root.rotation.y, dx = eye.x - you.root.position.x, dz = eye.z - you.root.position.z, facing = (dz * Math.cos(a) - dx * Math.sin(a)) / (Math.hypot(dx, dz) || 1); // what points away from you has no glare
      for (let i = 0; i < 6; i++) { const back = i > 1, q = (back ? you.points.tail : you.points.head)[i & 1]!; you.spot(q, lamp); if (i > 3) lamp.y -= 0.1;
        const k = (back ? (i > 3 ? reverse * 0.5 : brake * 1.1 + head * 0.25) : head * 1.2) * clamp(0.5 + (back ? facing : -facing) * 0.7, 0, 1), c = !back ? HEAD : i > 3 ? WHITE : RED; lampAt.setXYZ(i, lamp.x, lamp.y, lamp.z); lampC.setXYZ(i, c[0] * k, c[1] * k, c[2] * k); }
      lampAt.needsUpdate = lampC.needsUpdate = true;
    },
    update() {
      shared.uLampEnd.value = 1e9; shared.uLampOn.value = site.lamps; shared.uLampFrom.value = -1e9; shared.uLampJoin.value.set(0, 0, 1e9); shared.uLamps.value.set(GAP, 0, TALL, 1); shared.uHalf.value = ROW + 1.4; shared.uSkyYaw.value = 0; shared.uRoadAt.value.set(0, 0, 0); shared.uRoadUp.value.set(0, 1, 0);
      site.live.move(at, shared.uTime.value); at.needsUpdate = true;
    },
    dispose() { for (const o of geos) o.dispose(); for (const c of friends) c.dispose(); traffic.dispose(); },
  };
}
