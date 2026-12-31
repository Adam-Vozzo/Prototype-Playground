import * as THREE from 'three';
import type { Leg } from '../../core/leg';
import { clamp } from '../../core/rng';
import { shared } from '../../paint/materials';
import { Glows, K, Mesher } from '../../paint/mesher';
import { REACH, bridges, shoreAt } from './bayshore';

/** Metres a second, how steeply it comes down, and how high it crosses the road: low, so never near a bridge, a crane or a chimney. */
const SPEED = 72, SINK = 0.052, OVER = 56;
const TALL = new Set(['refinery', 'boxes', 'park']);

/** An airliner on its way down to the airport in the bay: lamps far ahead, then a great dark belly over the road, then gone. */
export class BayLive {
  readonly root = new THREE.Group();
  private plane = new THREE.Group(); private bin: { dispose(): void }[] = [];
  private leg: Leg | null = null; private time = -1; private wait = 3; private flown = 0; private far = 0; private count = 0;
  private from = new THREE.Vector3(); private way = new THREE.Vector3();
  constructor(paint: THREE.Material, glow: THREE.Material, quad: THREE.BufferGeometry) { 
    const lights = airliner(paint, glow, quad, this.plane, this.bin); this.root.add(this.plane);
    // Its lamps come up out of the haze, and are never simply there.
    lights.onBeforeRender = (_r, _s, _c, _g, material) => { shared.uBorn.value = clamp(this.flown / 160, 0, 1); (material as THREE.ShaderMaterial).uniformsNeedUpdate = true; };
    lights.onAfterRender = () => { shared.uBorn.value = 1; };
    this.root.visible = false; }

  /** Call every frame with the road you're on. */
  frame(leg: Leg, s: number, speed: number): void {
    const now = shared.uTime.value, dt = this.time < 0 ? 0 : clamp(now - this.time, 0, 0.1); this.time = now;
    if (leg.spec.place !== 'bayshore') { this.root.visible = false; this.leg = null; return; }
    if (leg !== this.leg) { this.leg = leg; this.root.visible = false; this.wait = 3; }
    if (!this.root.visible) { if ((this.wait -= dt) < 0) this.launch(leg, s, speed); return; }
    this.flown += SPEED * dt; this.pose();
    if (this.flown > this.far + 700) { this.root.visible = false; this.wait = 26 + (this.count * 17) % 23; }
  }
  /** Sets one off, to cross the road above a place you'll be near when it gets there. */
  launch(leg: Leg, s: number, speed: number): void {
    const v = clamp(speed, 25, 75), time = 9.5, meet = s + v * time + 190; // it crosses 190 m in front of you
    if (meet > leg.length || leg.inTunnel(meet) || bridges(leg).some((b) => Math.abs(b - meet) < REACH + 90) || [-120, 0, 120, 280].some((o) => TALL.has(shoreAt(leg, meet + o, -1)) || TALL.has(shoreAt(leg, meet + o, 1)))) { this.wait = 2; return; }
    const f = leg.at(meet), side = this.count++ % 2 ? 1 : -1, turn = f.heading + side * 0.3; // it comes towards you, a little across
    this.way.set(-Math.sin(turn), -SINK, Math.cos(turn)); this.flown = 0; this.far = SPEED * time;
    this.from.set(f.x, f.y + OVER, f.z).addScaledVector(this.way, -this.far);
    this.plane.rotation.set(0.05, Math.atan2(this.way.x, this.way.z) + Math.PI, 0, 'YXZ'); this.root.visible = true; this.pose();
  }
  private pose(): void { this.plane.position.copy(this.from).addScaledVector(this.way, this.flown); this.plane.updateMatrixWorld(true); }
  clear(): void { this.leg = null; this.time = -1; this.root.visible = false; }
  dispose(): void { for (const b of this.bin) b.dispose(); }
}

/** A wide twin, nose towards -Z, wheels and flaps down. 54 m long. */
function airliner(paint: THREE.Material, glow: THREE.Material, quad: THREE.BufferGeometry, g: THREE.Group, bin: { dispose(): void }[]): THREE.Mesh {
  const m = new Mesher(new THREE.Vector3()), lamps = new Glows(new THREE.Vector3()), N = 10; m.near(0, 999, 0);
  // Body: rings of ten from nose to tail; white above, a blue belly.
  const rings = [[-27, 0.3, -0.5], [-25.6, 1.5, -0.3], [-22.5, 2.6, 0], [-17, 2.95, 0], [12, 2.95, 0], [20, 2.1, 0.7], [27, 0.5, 1.9]] as const;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < N; k++) {
    const P = (r: readonly [number, number, number], j: number): [number, number, number] => { const a = (j / N) * Math.PI * 2; return [Math.cos(a) * r[1], Math.sin(a) * r[1] + r[2], r[0]]; }, a = rings[i]!, b = rings[i + 1]!;
    m.use({ color: k >= N / 2 ? [0.2, 0.26, 0.42] : [0.8, 0.78, 0.78], kind: K.METAL, seed: 0.3, glow: 0.12 }); m.quad(P(a, k), P(b, k), P(b, k + 1), P(a, k + 1));
  }
  const slab = (x0: number, z0: number, c0: number, y0: number, x1: number, z1: number, c1: number, y1: number, t: number): void => { // a wing: root and tip chords, a thickness
    const A = [x0, y0, z0], B = [x1, y1, z1], q = (p: number[], c: number, up: number): [number, number, number] => [p[0]!, p[1]! + up, p[2]! + c];
    m.quad(q(A, 0, 0), q(B, 0, 0), q(B, c1, 0), q(A, c0, 0)); m.quad(q(A, c0 * 0.3, t), q(B, c1 * 0.3, t * 0.4), q(B, c1, 0), q(A, c0, 0)); m.quad(q(A, 0, 0), q(B, 0, 0), q(B, c1 * 0.3, t * 0.4), q(A, c0 * 0.3, t));
  };
  for (const x of [-1, 1]) {
    m.use({ color: [0.46, 0.48, 0.56], kind: K.METAL, seed: 0.6 });
    slab(x * 2.4, -5.5, 10.5, -1.6, x * 24.5, 7.5, 3, 1.1, 0.9); slab(x * 4, 5.6, 3, -2.3, x * 15, 9, 1.8, -0.9, 0.2); slab(x * 1, 19.5, 5, 1.6, x * 9.5, 24.5, 2.2, 2.3, 0.4);
    m.use({ color: [0.62, 0.2, 0.16], kind: K.METAL, seed: 0.5 }).box(x * 8.4, -4, -5.6, 0, 2.7, 2.7, 5.4); m.use({ color: [0.08, 0.08, 0.12], kind: K.PLAIN }).box(x * 8.4, -3.7, -8.36, 0, 2.1, 2.1, 0.12);
    m.use({ color: [0.1, 0.1, 0.14], kind: K.PLAIN }).box(x * 3.4, -5.4, 2.4, 0, 0.35, 3.6, 0.35); m.box(x * 3.4, -6, 2.4, 0, 1.1, 1.2, 3.2);
    m.use({ color: [1, 0.86, 0.6], kind: K.PLAIN, glow: 0.8 }); for (let z = -21; z < 15; z += 1.7) m.box(x * 2.86, 0.55, z, 0, 0.12, 0.5, 0.7);
    // Landing lamps in the wing roots and on the nose leg; red to port, green to starboard; a strobe at each tip.
    lamps.add([x * 3.6, -1.4, -6.2], [3.6, 3.3, 2.6], 5.5, 1); lamps.add([x * 24.6, 1.2, 7], x < 0 ? [1, 0.1, 0.06] : [0.1, 0.9, 0.4], 1.6, 0.5);
    m.use({ color: [1, 1, 1], kind: K.PLAIN, glow: 1 }).box(x * 3.6, -1.7, -6, 0, 0.8, 0.5, 0.3); m.use({ color: [1, 0.95, 0.9], kind: K.BLINK, seed: x < 0 ? 0.2 : 0.21 }).box(x * 24.6, 0.9, 9, 0, 0.5, 0.4, 0.5);
  }
  m.use({ color: [0.62, 0.2, 0.16], kind: K.METAL, seed: 0.4, glow: 0.16 });
  for (const x of [-0.22, 0.22]) m.quad([x, 2.4, 15.5], [x, 2.2, 25], [x * 0.5, 12, 27.5], [x * 0.5, 12, 23.5]); m.quad([-0.22, 2.4, 15.5], [0.22, 2.4, 15.5], [0.11, 12, 23.5], [-0.11, 12, 23.5]);
  m.use({ color: [0.1, 0.1, 0.14], kind: K.PLAIN }).box(0, -5, -19, 0, 0.3, 3, 0.3); m.box(0, -5.6, -19, 0, 0.8, 1, 1);
  m.use({ color: [1, 0.1, 0.06], kind: K.BLINK, seed: 0.7 }).box(0, -3.3, 0, 0, 0.6, 0.4, 0.6); m.box(0, 12, 25.5, 0, 0.4, 0.4, 0.6);
  lamps.add([0, -3.4, -19.4], [3.2, 2.9, 2.3], 4.6, 1);
  const geo = m.build(); bin.push(geo); g.add(new THREE.Mesh(geo, paint));
  const lg = new THREE.InstancedBufferGeometry(); lg.index = quad.index; lg.setAttribute('position', quad.getAttribute('position')); bin.push(lg);
  lg.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(lamps.at), 3)); lg.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(lamps.color), 3)); lg.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(lamps.size), 2));
  lg.instanceCount = lamps.size.length / 2; lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 32);
  const l = new THREE.Mesh(lg, glow); l.renderOrder = 5; g.add(l); return l;
}
