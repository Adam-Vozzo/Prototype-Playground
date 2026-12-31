import * as THREE from 'three';
import { makeTraffic } from '../../cars/cars';
import type { Leg } from '../../core/leg';
import { Rng } from '../../core/rng';
import type { TrafficCar, TrafficKind } from '../../core/types';
import { glowMaterial, shared } from '../../paint/materials';
import { FAR } from './edges';
import { oppositeSpans } from './layout';

const CARS = 26, SPREAD = 1100, WHITE = [1, 0.84, 0.56], RED = [0.75, 0.05, 0.03];
const SIZE: Partial<Record<TrafficKind, [length: number, width: number, eyes: number]>> = { sedan: [4.6, 1.72, 0.62], kei: [3.3, 1.44, 0.66], truck: [9.4, 2.4, 0.85] };
/** Cars on the Bayshore line's other carriageway: the same cars as on yours, headlights streaming past. */
export class Oncoming {
  readonly root = new THREE.Group();
  private all: { at: number; v: number; car: TrafficCar }[] = []; private seen: TrafficCar[] = [];
  private models = makeTraffic(); private mat = glowMaterial();
  private geo = new THREE.InstancedBufferGeometry(); private quad = new THREE.PlaneGeometry(2, 2);
  private at = new Float32Array(CARS * 4 * 3); private color = new Float32Array(CARS * 4 * 3); private size = new Float32Array(CARS * 4 * 2);
  private p = [0, 0, 0]; private last = 0;
  constructor() {
    const rng = new Rng(77);
    for (let i = 0; i < CARS; i++) {
      const kind: TrafficKind = rng.chance(0.2) ? 'truck' : rng.chance(0.3) ? 'kei' : 'sedan', [length, width] = SIZE[kind]!, v = rng.range(20, 31);
      this.all.push({ at: (i / CARS) * SPREAD + rng.range(-14, 14), v, car: { id: -1 - i, kind, tint: rng.int(0, 7), length, width, dir: -1, lane: rng.int(0, 2), blinker: 0, braking: false, s: 0, d: 0, yaw: 0, vs: -v, vd: 0, yawRate: 0, speed: v } as unknown as TrafficCar });
    }
    const g = this.geo; g.index = this.quad.index; g.setAttribute('position', this.quad.getAttribute('position'));
    for (const [k, a, n] of [['aAt', this.at, 3], ['aColor', this.color, 3], ['aSize', this.size, 2]] as const) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
    const lights = new THREE.Mesh(g, this.mat); lights.frustumCulled = false; lights.renderOrder = 5;
    this.root.add(this.models.root, lights);
  }
  /** Follow the car along `leg`; cars wrap round ahead of and behind it. */
  frame(leg: Leg, s: number): void {
    const spans = oppositeSpans(leg); this.root.visible = spans.length > 0;
    const now = shared.uTime.value, dt = Math.min(0.1, Math.max(0, now - this.last)); this.last = now;
    if (!spans.length) return;
    let n = 0; this.seen.length = 0;
    for (const c of this.all) {
      c.at -= c.v * dt; const rel = ((((c.at - s + 200) % SPREAD) + SPREAD) % SPREAD) - 200, at = s + rel, t = c.car as TrafficCar & { lane: number };
      let on = false; for (const [a, z] of spans) if (at > a + 8 && at < z - 8) on = true;
      if (!on) continue;
      const f = leg.at(at, frame), cs = Math.cos(f.heading), sn = Math.sin(f.heading), [, , high] = SIZE[t.kind]!;
      t.leg = leg; t.s = at; t.d = f.half + FAR.at + 3.2 + t.lane * 3.5; if (rel > -40 && rel < 420) this.seen.push(t); /* beyond that, only lights */ leg.place(at, t.d, 0, this.p);
      for (let k = 0; k < 4; k++) {
        const tail = k > 1, x = (k & 1 ? 0.36 : -0.36) * t.width, z = (tail ? 0.52 : -0.52) * t.length; // towards us, or away
        this.at[n * 3] = this.p[0]! + cs * x + sn * z; this.at[n * 3 + 1] = this.p[1]! + high; this.at[n * 3 + 2] = this.p[2]! + sn * x - cs * z;
        this.color.set(tail ? RED : WHITE, n * 3); this.size[n * 2] = tail ? 0.34 : 0.62; this.size[n * 2 + 1] = 1; n++;
      }
    }
    this.models.update(this.seen, dt); this.geo.instanceCount = n;
    for (const k of NAMES) (this.geo.getAttribute(k) as THREE.InstancedBufferAttribute).needsUpdate = true;
  }
  dispose(): void { this.geo.dispose(); this.quad.dispose(); this.mat.dispose(); this.models.dispose(); }
}
const frame = { x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 0 }, NAMES = ['aAt', 'aColor', 'aSize'];
