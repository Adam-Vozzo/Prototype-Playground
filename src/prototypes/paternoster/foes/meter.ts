/** Meter: an electricity meter on wire legs. The disc never stops turning; it speeds up near anything warm. */
import { clamp, easeOut } from '../core/math';
import type { Foe, FoeDef } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, gapTo, go, habit, Machine, ready, staff, staffModel, stand, tired, turn, walk } from './machine';

const WIND = 0.32;
const HOP = 0.3;

const legs = (pairs: readonly [number, number][]) => {
  const s = new Shape();
  for (const [x, z] of pairs) {
    s.bar([x * 0.16, 0.02, z * 0.08], [x * 0.42, 0.2, z * 0.26], 0.03, { color: 0xb4bec4, tile: 'plain', sides: 3 });
    s.bar([x * 0.42, 0.2, z * 0.26], [x * 0.54, -0.24, z * 0.36], 0.03, { color: 0x6c7880, top: 0xc8d2d6, tile: 'plain', sides: 3 });
  }
  return s;
};

const model = staffModel({
  root: {},
  body: {
    parent: 'root', at: [0, 0.26, 0],
    shape: new Shape()
      .box(0.5, 0.36, 0.3, { at: [0, 0.2, 0], color: 0x9b9484, top: 0xdcd4ba, tile: 'enamel', taper: 0.88 })
      .box(0.56, 0.12, 0.36, { at: [0, 0.03, 0], color: 0x4a3530, tile: 'grime' })
      .box(0.34, 0.07, 0.04, { at: [0, 0.06, 0.18], color: 0xf0ead6, tile: 'number', uv: 0 }),
  },
  // its eye: a glass porthole, and the disc behind it
  eye: { parent: 'body', at: [0, 0.24, 0.15], shape: new Shape().cyl(0.17, 0.19, 0.06, { rot: [1.57, 0, 0], sides: 8, color: 0x2a2522, tile: 'plain' }) },
  disc: {
    parent: 'eye', at: [0, 0, 0.045],
    shape: new Shape().cyl(0.135, 0.135, 0.03, { rot: [1.57, 0, 0], sides: 7, color: 0xffe9b0, glow: 1, tile: 'plain' }).box(0.07, 0.15, 0.03, { at: [0, 0.075, 0.012], color: 0x30201a, tile: 'plain' }),
  },
  legsA: { parent: 'root', at: [0, 0.26, 0], shape: legs([[1, 1], [-1, -1]]) },
  legsB: { parent: 'root', at: [0, 0.26, 0], shape: legs([[-1, 1], [1, -1]]) },
  // cut ends of the supply cable, feeling about
  wire: { parent: 'body', at: [0, 0.38, -0.06], shape: new Shape().bar([0.06, 0, 0], [0.16, 0.24, -0.06], 0.028, { color: 0xd84c3c, sides: 3 }).bar([-0.06, 0, 0], [-0.13, 0.28, -0.02], 0.028, { color: 0x7fa8d8, sides: 3 }) },
});

class MeterView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private spin = 0;
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 11;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const k = clamp(this.speed / 2.5, 0, 1.2);
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const idle = 1 - this.alert;
    // units per minute: slow for lamps, fast for you
    this.spin += dt * (1.2 + this.alert * 6 + this.tell * 26);
    n.disc.rotation.z = -this.spin;
    // two pairs of legs, scissoring
    n.legsA.rotation.y = s * 0.42 * k;
    n.legsB.rotation.y = -s * 0.42 * k;
    n.legsA.position.y += Math.max(0, c) * 0.08 * k;
    n.legsB.position.y += Math.max(0, -c) * 0.08 * k;
    n.body.position.y += Math.abs(s) * 0.05 * k;
    n.body.rotation.z = s * 0.14 * k;
    n.body.rotation.y = this.look * 0.4 + drift(t * 1.6, this.rnd(1) * 9) * 0.5 * idle;
    n.wire.rotation.set(-0.2 - this.speed * 0.08 + Math.sin(t * 7 + this.rnd(2) * 6) * 0.12, 0, Math.sin(t * 5.3 + this.rnd(3) * 6) * 0.16);
    // asleep on its base, legs folded, waking with a tick every so often
    const tick = habit(t, 3.4, 0.22, this.rnd(4) * 3.4);
    const sit = 0.17 * idle;
    n.body.position.y -= sit - Math.sin(tick * Math.PI) * 0.07 * idle;
    n.legsA.rotation.z = n.legsB.rotation.z = 0;
    n.legsA.scale.y = n.legsB.scale.y = 1 - 0.35 * idle;
    // crouch and stare up; then stretch out and bite
    const w = this.tell;
    n.body.position.y -= 0.13 * w;
    n.body.position.z -= 0.12 * w;
    n.body.rotation.x = -0.26 - 0.4 * w;
    n.disc.scale.setScalar(1 + w * 0.45);
    n.eye.scale.setScalar(1 + w * 0.15);
    if (f.state === 'hop') {
      const q = clamp(f.st / HOP, 0, 1);
      n.body.rotation.x = 0.6 * Math.sin(q * Math.PI * 0.8);
      n.legsA.rotation.x = 0.7;
      n.legsB.rotation.x = -0.5;
      n.legsA.scale.z = n.legsB.scale.z = 1.25;
    }
    if (f.state === 'rest' || f.state === 'tossed') {
      // on its back for a moment, legs going
      const up = f.state === 'tossed' ? 1 : clamp((0.75 - f.st) * 6, 0, 1) * clamp(f.st * 9, 0, 1);
      n.root.rotation.z += (f.state === 'tossed' ? f.st * 9 : 1.2 * easeOut(up)) * (f.id % 2 ? 1 : -1);
      n.root.position.y += 0.2 * up;
      n.legsA.rotation.y = Math.sin(t * 30) * 0.5 * up;
      n.legsB.rotation.y = -Math.sin(t * 30) * 0.5 * up;
    }
  }
}

export const meter: FoeDef = staff({
  kind: 'meter', name: 'Meter', role: 'swarm', toughness: 0.8, bite: 0.05, speed: 4.1, r: 0.27, h: 0.75, mass: 0.6, cost: 0.5, overtime: 2, stuff: 'glass', startle: 0.3,
  view: (stage, f) => new MeterView(stage, f),
  think(f, g, dt) {
    const h = g.hero;
    const m = f.mem;
    switch (f.state) {
      case 'tossed': {
        // coughed out of a chute: see chute.ts, which sets the flight
        const k = Math.min(1, f.st / 0.55);
        stand(f);
        f.x = m.fromX + (m.toX - m.fromX) * k;
        f.z = m.fromZ + (m.toZ - m.fromZ) * k;
        m.hop = 1.1 * (1 - k) + Math.sin(k * Math.PI) * 1.5;
        if (k < 1) return;
        m.hop = 0;
        f.away = false;
        g.fx.burst('dust', f.x, f.y + 0.1, f.z, { power: 0.2, n: 3 });
        go(f, 'rest');
        return;
      }
      case 'wind':
        stand(f);
        face(f, g, dt, 0.05);
        f.tell = Math.min(1, f.st / WIND);
        if (f.tell < 1) return;
        f.tell = 0;
        m.dirX = Math.sin(f.yaw);
        m.dirZ = Math.cos(f.yaw);
        m.bit = 0;
        g.bus.emit('foeAct', { foe: f, kind: 'hop' });
        go(f, 'hop');
        return;
      case 'hop': {
        const k = Math.min(1, f.st / HOP);
        f.wx = m.dirX * 7.4;
        f.wz = m.dirZ * 7.4;
        m.hop = Math.sin(k * Math.PI) * 0.75;
        if (!m.bit && k > 0.3 && gapTo(f, g) < 0.22) {
          m.bit = 1;
          g.hurtHero(f.bite, f, m.dirX, m.dirZ, { push: 2 });
          g.bus.emit('foeAct', { foe: f, kind: 'bite' });
        }
        if (k < 1) return;
        m.hop = 0;
        go(f, 'rest');
        return;
      }
      case 'rest':
        stand(f);
        if (f.st > 0.7) {
          go(f, 'idle');
          tired(f, g, 0.5, 1.8);
        }
        return;
      default: {
        const gap = gapTo(f, g);
        const r = g.route(f.x, f.z);
        // a scattered flock: everyone weaves on their own line, in darts and pauses
        const w = Math.sin(g.time * 2.3 + f.id * 2.4) * 0.8 + Math.sin(g.time * 0.9 + f.id) * 0.5;
        const pause = Math.sin(g.time * 3.1 + f.id * 1.9) < -0.72 ? 0.15 : 1;
        const in_ = gap > 2.4 ? 1 : gap < 1.2 ? -0.7 : 0.05;
        walk(f, g, (r.x * in_ + r.z * w) * pause, (r.z * in_ - r.x * w) * pause, f.def.speed, 1.1);
        face(f, g, dt, 0.08);
        if (gap < 2.5 && gap > 0.4 && ready(f, g) && g.land.sight(f.x, f.z, h.x, h.z) && turn(g, 0.14) && g.claim(f, 'melee', 0.75)) {
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'hop' });
        }
      }
    }
  },
});
