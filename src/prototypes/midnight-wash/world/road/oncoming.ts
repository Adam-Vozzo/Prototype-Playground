import * as THREE from 'three';
import { makeTraffic, trafficLamps } from '../../cars/cars';
import type { Leg } from '../../core/leg';
import { Rng } from '../../core/rng';
import type { TrafficCar, TrafficKind } from '../../core/types';
import { shared } from '../../paint/materials';
import { nearLeg, nearS } from '../chunk';
import { FAR } from './edges';
import { oppositeSpans } from './layout';
import { MOVING } from './lights';

const CARS = MOVING / 4, SPREAD = 1100, WHITE = [1, 0.84, 0.56], RED = [0.75, 0.05, 0.03];
const SIZE: Partial<Record<TrafficKind, [length: number, width: number]>> = { sedan: [4.6, 1.72], truck: [9.4, 2.4] };
/** Cars on the Bayshore line's other carriageway: the same cars as on yours, headlights streaming past. */
export class Oncoming {
  readonly root = new THREE.Group();
  private all: { at: number; v: number; car: TrafficCar }[] = []; private seen: TrafficCar[] = [];
  private models = makeTraffic(); private at = new Float32Array(MOVING * 3); private glow = new Float32Array(MOVING * 2); private n = 0;
  private p = [0, 0, 0]; private last = 0; private on: Leg | null = null; private was = 0;
  constructor() {
    const rng = new Rng(77);
    for (let i = 0; i < CARS; i++) {
      const kind: TrafficKind = rng.chance(0.2) ? 'truck' : 'sedan', [length, width] = SIZE[kind]!, v = rng.range(20, 31);
      this.all.push({ at: (i / CARS) * SPREAD + rng.range(-14, 14), v, car: { id: -1 - i, kind, tint: rng.int(0, kind === 'truck' ? 2 : 7), length, width, dir: -1, lane: rng.int(0, 2), blinker: 0, braking: false, s: 0, d: 0, yaw: 0, vs: -v, vd: 0, yawRate: 0, speed: v } as unknown as TrafficCar });
    }
    this.root.add(this.models.root);
  }
  /** Follow the car along `leg`; cars wrap round ahead of and behind it. */
  frame(road: Leg, along: number): void {
    // Already there before you reach the bay, and still there on the branch you didn't take.
    const next = road.spec.place === 'bayshore' && along > road.length - 90 ? road.next.find((n) => n.spec.place === 'bayshore') : null, leg = next ?? nearLeg(road, along, 'bayshore', 1100, 700) ?? road, s = nearS(leg, road, along);
    if (leg !== this.on) { for (const c of this.all) c.at += s - this.was; this.on = leg; } this.was = s;
    const spans = oppositeSpans(leg); this.root.visible = spans.length > 0;
    const now = shared.uTime.value, dt = Math.min(0.1, Math.max(0, now - this.last)); this.last = now;
    this.n = 0; if (!spans.length) return;
    let n = 0; this.seen.length = 0; const wet = Math.min(1, Math.max(0, shared.uWet.value * 1.6 - 0.5)) * 0.8;
    for (const c of this.all) {
      c.at -= c.v * dt; const rel = ((((c.at - s + 200) % SPREAD) + SPREAD) % SPREAD) - 200, at = s + rel, t = c.car as TrafficCar & { lane: number };
      let on = false; for (const [a, z] of spans) if (at > a + 8 && at < z - 8) on = true;
      if (!on) continue;
      const f = leg.at(at, frame), cs = Math.cos(f.heading), sn = Math.sin(f.heading), eyes = trafficLamps(t.kind, t.tint);
      t.leg = leg; t.s = at; t.d = f.half + FAR.at + 3.2 + t.lane * 3.5; if (rel > -40 && rel < 420) this.seen.push(t); /* beyond that, only lights */ leg.place(at, t.d, 0, this.p);
      // A lamp shines the way it faces: full in your eyes, and nothing once the car is beside you, so no glow hangs in the air past its nose.
      const seen = rel / Math.sqrt(rel * rel + t.d * t.d), tail = seen < 0, eye = tail ? eyes.tail : eyes.head, u = Math.min(1, Math.max(0, (Math.abs(seen) - 0.55) / 0.35)), lit = u * u * (3 - 2 * u), z = eye[2]! * 1.01;
      for (let k = 0; k < 4; k++) {
        // Two lamps on its face, and the same two lying in the wet road below.
        const x = (k & 1 ? 1 : -1) * eye[0]!, below = k > 1;
        this.at[n * 3] = this.p[0]! + cs * x + sn * z; this.at[n * 3 + 1] = this.p[1]! + eye[1]!; this.at[n * 3 + 2] = this.p[2]! + sn * x - cs * z;
        this.glow[n * 2] = (tail ? -1 : 1) * lit * (below ? wet : 1); this.glow[n * 2 + 1] = below ? 10 + eye[1]! : 1; n++;
      }
    }
    this.models.update(this.seen, dt); this.n = n;
    // Behind the median, only their lights reach your side of the wet road.
    for (const m of this.models.root.children) m.layers.set(1);
  }
  /** Their lamps, for Lights: two white in front or two red behind, whichever you can see, and their streaks on the wet road. Returns how many. */
  lights(base: THREE.Vector3, at: Float32Array, color: Float32Array, size: Float32Array): number {
    for (let i = 0; i < this.n; i++) {
      const g = this.glow[i * 2]!, c = g < 0 ? RED : WHITE, k = Math.abs(g);
      at[i * 3] = this.at[i * 3]! - base.x; at[i * 3 + 1] = this.at[i * 3 + 1]! - base.y; at[i * 3 + 2] = this.at[i * 3 + 2]! - base.z;
      color[i * 3] = c[0]! * k; color[i * 3 + 1] = c[1]! * k; color[i * 3 + 2] = c[2]! * k; size[i * 2] = g < 0 ? 0.34 : 0.55; size[i * 2 + 1] = this.glow[i * 2 + 1]!;
    }
    return this.n;
  }
  dispose(): void { this.models.dispose(); }
}
const frame = { x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 0 };
