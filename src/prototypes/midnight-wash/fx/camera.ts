import * as THREE from 'three';
import { fractions, roadFrame } from '../core/fractions';
import { clamp, damp, lerp, smooth } from '../core/rng';
import type { Leg } from '../core/leg';
import type { RoadFrame, SimEvent } from '../core/types';
import type { Sim } from '../sim/sim';

const DEG = Math.PI / 180;

/**
 * The chase camera: low and close, looking where the road goes rather than where the nose points.
 * Speed comes from the lens, the height and how far it hangs back, not from shaking. Knocks shove it once, away from the hit; a little shake follows.
 */
export class ChaseCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.2, 4000);
  /** Reduced motion or the setting turns this off: no shake, kicks, lean or lens punches. The framing stays the same. */
  shakeOn = true;
  /** How much taller than an ordinary car yours is, metres. A van's roof would hide the road, so you look over it from higher up and further back. */
  over = 0;
  private hang = 0; private fov = 58; private turn = 0; private swing = 0; private pitch = 0; private lean = 0; private high = 0; private out = 0;
  private shake = 0; private punch = 0; private t = 0;
  /** Shoves that spring back: sideways, forwards, up. Metres. */
  private kick = [0, 0, 0]; private bob = 0;
  private f = roadFrame(); private g = roadFrame(); private p = [0, 0, 0]; private car = [0, 0, 0];
  private was = -1e9; private sim: Sim | null = null;
  /** Where it's really looking, and how fast that's turning. */
  private yaw = 0; private yawV = 0; private tilt = 0; private tiltV = 0; private backed = false;
  /** What look() found: the angle to a place on the road, across and up. */
  private to = 0; private up = 0;
  constructor() { fractions(this, new Set(['backed'])); }

  /** The angle from the road here to a place further on, `aside` metres of it taken off. */
  private look(f: RoadFrame, on: Leg, s: number, aside: number): void {
    const q = on.at(s, this.g), past = Math.max(0, s - on.length), dx = q.x + Math.sin(q.heading) * past - f.x, dz = q.z - Math.cos(q.heading) * past - f.z, sin = Math.sin(f.heading), cos = Math.cos(f.heading), far = Math.max(4, sin * dx - cos * dz);
    this.to = Math.atan2(cos * dx + sin * dz - aside, far); this.up = Math.atan2(q.y - f.y, far);
  }

  /** Forget everything smoothed: a new road, or a photograph. The next update frames the car from scratch. */
  snap(): void { this.was = -1e9; }

  events(list: SimEvent[]): void {
    for (const e of list) {
      if (e.t === 'wall') { this.hit(e.power, -e.side * (0.1 + 0.34 * e.power), -0.2 * e.power); }
      else if (e.t === 'bump') { this.hit(e.power, -e.side * 0.16 * e.power, 0.1 + 0.5 * e.power); }
      else if (e.t === 'kick') { this.punch = Math.max(this.punch, 0.35 + 0.65 * e.power); }
      else if (e.t === 'knock' && e.you) this.hit(e.board ? 0.16 : 0.035, -e.side * (e.board ? 0.05 : 0.012), e.board ? 0.12 : 0.02);
      else if (e.t === 'joint') this.bob -= 0.16 * e.power;
    }
  }
  /** Something's landed in the back of the car. */
  land(): void { this.bob -= 0.11; }
  private hit(power: number, side: number, on: number): void {
    this.shake = Math.max(this.shake, power);
    if (Math.abs(side) > Math.abs(this.kick[0]!)) this.kick[0] = side;
    if (Math.abs(on) > Math.abs(this.kick[1]!)) this.kick[1] = on;
    this.kick[2] = Math.max(this.kick[2]!, 0.1 * power);
  }

  update(sim: Sim, dt: number, back: boolean): void {
    const c = sim.car, L = c.leg, f = L.at(c.s, this.f), v = c.speed, fast = clamp(v / 68, 0, 1.25), tall = smooth(1.15, 0.62, this.camera.aspect), calm = !this.shakeOn, tunnel = L.inTunnel(c.s);
    this.t += dt;
    const at = L.start + c.s, fresh = sim !== this.sim || Math.abs(at - this.was) > 40, still = at === this.was; this.sim = sim; this.was = at;
    const soft = (from: number, to: number, tau: number): number => (fresh ? to : damp(from, to, tau, dt));

    // Where the road is a second or so from now, as an angle from here.
    const reach = 16 + v * 0.62, over = c.s + reach - L.length;
    this.look(f, L, c.s + reach, c.d * 0.35); let bend = this.to, rise = this.up;
    if (over > 0 && L.next.length) {
      // Over a join, more and more the leg you'll be on, and only that one by the time you're there. Between two, some of each: nothing changes in one frame.
      const near = smooth(0, reach, over), right = L.next.length > 1 ? smooth(-1.6, 1.6, c.d) : 0; let b = 0, r = 0;
      for (let i = 0; i < L.next.length; i++) { const n = L.next[i]!, w = i ? right : 1 - right; if (w <= 0) continue; this.look(f, n, over, n.offset + (c.d - n.offset) * 0.35); b += this.to * w; r += this.up * w; }
      bend += (b - bend) * near; rise += (r - rise) * near;
    }
    this.pitch = soft(this.pitch, rise, calm ? 0.6 : 0.3);
    const course = Math.atan2(c.vd, Math.max(6, c.vs)), slip = c.yaw - course;
    // The camera swings with the path, and only a little with the nose, so a slide shows you the side of the car.
    this.swing = soft(this.swing, (course * 0.55 + slip * 0.22) * (calm ? 0.6 : 1), calm ? 0.3 : 0.13);
    const foe = sim.duel.on && sim.rival && sim.rival.leg === L ? sim.rival : null, ahead = foe ? foe.s - c.s : 0;
    const watch = foe && ahead > 4 && ahead < 70 ? Math.atan2(foe.d - c.d, ahead + 7) * 0.22 * (1 - ahead / 80) : 0;
    this.turn = soft(this.turn, clamp(bend * (calm ? 0.6 : 0.72) + (course * 0.3 + slip * 0.12 + watch) * (calm ? 0.4 : 1), -0.6, 0.6), calm ? 0.4 : 0.2);

    // Hangs back when you go, closes up when you brake.
    this.hang = soft(this.hang, clamp(c.ax * 0.055, -0.3, 0.75) + (c.boosting ? 0.35 : 0), 0.22);
    this.punch = Math.max(0, this.punch - dt / 0.45);
    const lens = lerp(54, 74, tall) + Math.pow(fast, 1.5) * lerp(17, 11, tall) * (calm ? 0.45 : 1) + (calm ? 0 : (c.boosting ? 5 : 0) + 5 * this.punch * this.punch + c.draft * 1.5);
    this.fov = soft(this.fov, lens, 0.2);
    const dolly = Math.pow(Math.tan((lerp(54, 74, tall) * DEG) / 2) / Math.tan((this.fov * DEG) / 2), 0.4);
    this.out = soft(this.out, c.slide, 0.05);
    const dist = (lerp(5.9, 7, tall) + 2 * this.over + 0.5 * this.out + this.hang * (calm ? 0.3 : 1)) * dolly * (back ? 1.05 : 1), dir = back ? -1 : 1;
    this.high = soft(this.high, lerp(2.3, 1.98, clamp(fast, 0, 1)) + 0.5 * tall + 2.3 * this.over + 0.16 * c.slide, 0.4);

    // Knocks.
    const settle = Math.exp(-dt / 0.075); this.kick[0]! *= settle; this.kick[1]! *= settle; this.kick[2]! *= settle; this.bob = damp(this.bob, 0, 0.06, dt);
    this.shake = Math.max(0, this.shake - dt / 0.3);
    const on = calm ? 0 : 1, rattle = 0.05 * this.shake * this.shake * on;
    const jx = this.kick[0]! * on + Math.sin(this.t * 143) * rattle, jy = (this.kick[2]! + this.bob * 0.35 - c.heave * 0.35) * on + Math.cos(this.t * 178) * rattle;

    // Stand behind the car, always over tarmac.
    const s = c.s - dist * dir + this.kick[1]! * on * dir, edge = Math.max(0.5, L.at(s, this.g).half - 0.55);
    const d = clamp(c.d - Math.sin(this.swing) * dist * dir + jx, -edge, edge);
    L.place(s, d, this.high + jy, this.p); L.place(c.s, c.d, 0.75, this.car);
    this.camera.position.set(this.p[0]!, this.p[1]!, this.p[2]!);
    // Aim: along the road's angle, tilted with its slope. In a tall window the car sits higher, clear of your thumbs.
    let heading = f.heading + (back ? Math.PI + course * 0.5 : this.turn), tilt = (back ? -Math.atan(f.slope) : this.pitch * (calm ? 0.35 : 0.6)) - lerp(0.045, 0.085, tall);
    if (!back) { // Whatever the road does, you stay in the picture: clear of the edges, and of the dials along the bottom.
      const x = this.car[0]! - this.p[0]!, y = this.car[1]! - this.p[1]!, z = this.car[2]! - this.p[2]!, half = (this.fov * DEG) / 2, wide = Math.atan(Math.tan(half) * this.camera.aspect);
      const to = Math.atan2(x, -z), off = Math.atan2(Math.sin(heading - to), Math.cos(heading - to)), most = wide * lerp(calm ? 0.4 : 0.27, 0.4 - 0.22 * this.out, tall); // sideways it needs more room in a narrow window
      heading = to + clamp(off, -most, most);
      tilt = Math.min(tilt, Math.atan2(y, Math.hypot(x, z)) + half * lerp(calm ? 0.62 : 0.5, 0.28, tall));
    }
    // The road is made of short straight pieces, and all of the above has corners in it. The head on your neck doesn't.
    if (fresh || back !== this.backed) { this.yaw = heading; this.yawV = 0; this.tilt = tilt; this.tiltV = 0; } this.backed = back;
    if (still) this.yawV = this.tiltV = 0; // paused: nothing's going by, so nothing carries on turning
    if (dt > 0) {
      const a = Math.exp(-(calm ? 8 : 13) * dt), e = Math.atan2(Math.sin(heading - this.yaw), Math.cos(heading - this.yaw)) - this.yawV * dt; this.yaw += this.yawV * dt + (1 - a * a) * e; this.yawV += ((1 - a) * (1 - a) * e) / dt;
      const b = Math.exp(-(calm ? 4 : 6) * dt), h = tilt - this.tilt - this.tiltV * dt; this.tilt += this.tiltV * dt + (1 - b * b) * h; this.tiltV += ((1 - b) * (1 - b) * h) / dt;
    }
    this.camera.rotation.set(this.tilt, -this.yaw, 0, 'YXZ');
    this.lean = soft(this.lean, calm ? 0 : clamp(c.ay * 0.0021, -0.038, 0.038) * (tunnel ? 0.5 : 1) + f.bank * 0.35, 0.28);
    if (!back) this.camera.rotateZ(-this.lean);
    this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(true);
  }
}
