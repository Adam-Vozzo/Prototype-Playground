/** Sweeper: a bucket with a mop for hair and a broom for each arm. Mostly it sweeps. Now it sweeps you. */
import { clamp, easeOut, Spring } from '../core/math';
import type { Foe, FoeDef } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, gapTo, go, habit, Machine, ready, sign, signOf, staff, staffModel, stalk, stand, tired, turn, unsign, walk } from './machine';

const REACH = 1.75;
const ARC = 150;
const WIND = 0.45;

const arm = (side: 1 | -1) => {
  const s = new Shape();
  s.bar([0, 0.06, 0], [side * 0.05, -0.02, 0.95], 0.045, { color: 0xc49454, tile: 'plank' });
  s.box(0.62, 0.13, 0.13, { at: [side * 0.05, -0.02, 0.98], color: 0xb0433a, tile: 'enamel' });
  s.box(0.6, 0.16, 0.24, { at: [side * 0.05, -0.02, 1.13], rot: [1.57, 0, 0], color: 0xf0d070, top: 0xb98f3c, tile: 'cable', taper: [0.86, 0.6] });
  return s;
};
/** A ring of wet yarn. Leaves a gap at the front to look out of. */
const strands = (n: number, r0: number, r1: number, y0: number, y1: number, r: number, turn: number, color: number) => {
  const s = new Shape();
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const x = Math.sin(a);
    const z = Math.cos(a);
    s.bar([x * r1, y1 + (i % 2) * 0.05, z * r1], [x * r0, y0, z * r0], r, { sides: 3, color, top: 0xe4dabc, tile: 'cable', vary: 0.16 });
  }
  return s;
};
const foot = (side: number) => new Shape().box(0.24, 0.14, 0.42, { at: [side * 0.02, 0.07, 0.06], color: 0x7d5a3a, top: 0xc29a62, tile: 'plank', taper: [0.8, 0.86] });

const model = staffModel({
  root: {},
  footL: { parent: 'root', at: [0.17, 0, 0], shape: foot(1) },
  footR: { parent: 'root', at: [-0.17, 0, 0], shape: foot(-1) },
  bucket: {
    parent: 'root', at: [0, 0.16, 0],
    shape: new Shape()
      .cyl(0.4, 0.26, 0.52, { at: [0, 0, 0], base: true, sides: 8, color: 0x7f8f9a, top: 0xc6d4da, tile: 'steel' })
      .cyl(0.43, 0.43, 0.09, { at: [0, 0.5, 0], sides: 8, open: true, color: 0xe2ecee, tile: 'steel' }),
  },
  mop: {
    parent: 'bucket', at: [0, 0.5, 0],
    shape: new Shape()
      .ball(0.31, { at: [0, 0.02, 0], seg: 6, cut: 0.5, color: 0xc4b78e, top: 0xe8dfc2, tile: 'knit' })
      .bar([0, 0.26, -0.02], [-0.1, 0.62, -0.12], 0.045, { color: 0xc49454, tile: 'plank' })
      .add(strands(5, 0.2, 0.42, 0.24, -0.24, 0.1, 0.63, 0xb5a67e))
      .box(0.13, 0.14, 0.08, { at: [0.11, 0.06, 0.33], color: 0xeaf6ff, glow: 1, tile: 'plain' })
      .box(0.13, 0.14, 0.08, { at: [-0.11, 0.06, 0.33], color: 0xeaf6ff, glow: 1, tile: 'plain' }),
  },
  locks: { parent: 'mop', at: [0, 0.14, 0], shape: strands(6, 0.16, 0.5, 0.14, -0.3, 0.085, 0.52, 0xc9bb92) },
  armL: { parent: 'bucket', at: [0.4, 0.4, 0], shape: arm(1) },
  armR: { parent: 'bucket', at: [-0.4, 0.4, 0], shape: arm(-1) },
});

class SweeperView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private swing = 0;
  private hair = new Spring(0, 90, 7);
  private hairX = new Spring(0, 90, 7);
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 5.4;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const k = clamp(this.speed / 2.4, 0, 1.1);
    const s = Math.sin(this.phase);
    const a = this.alert;
    // a shuffle: feet barely leave the floor, the bucket rocks and slops
    n.footL.position.z += s * 0.17 * k;
    n.footR.position.z -= s * 0.17 * k;
    n.footL.position.y += Math.max(0, Math.cos(this.phase)) * 0.07 * k;
    n.footR.position.y += Math.max(0, -Math.cos(this.phase)) * 0.07 * k;
    n.bucket.rotation.z = Math.cos(this.phase) * 0.13 * k;
    n.bucket.position.y += Math.abs(s) * 0.05 * k;
    n.bucket.rotation.x = 0.1 * k;

    // its own work: long slow strokes, now and then a lean on the handle
    const lean = habit(t, 9, 2.6, this.rnd(1) * 9) > 0 ? 1 : 0;
    const work = Math.sin(t * 2.1 + this.rnd(2) * 6);
    const idle = 1 - a;
    n.bucket.rotation.y += work * 0.35 * idle * (1 - lean);
    n.mop.rotation.z = drift(t, this.rnd(3) * 9) * 0.12;
    n.mop.rotation.y = this.look * 0.7 + drift(t * 0.8, this.rnd(4) * 9) * 0.5 * idle;
    const down = 0.46;
    n.armR.rotation.set(down + work * 0.05, 0.25 + work * 0.4 * idle - s * 0.25 * k * a, 0);
    n.armL.rotation.set(down - work * 0.05 - lean * idle * 1.5, -0.25 + work * 0.4 * idle - s * 0.25 * k * a, 0);
    // cross with you: arms wide and brooms up off the floor
    n.armR.rotation.y -= 0.42 * a;
    n.armL.rotation.y += 0.42 * a;
    n.armR.rotation.x -= 0.2 * a;
    n.armL.rotation.x -= 0.2 * a;

    // wind: twist right round with both brooms back; then let go
    if (f.state === 'swing') this.swing = easeOut(clamp(f.st / 0.16, 0, 1));
    else if (f.state === 'wind') this.swing = 0;
    const w = f.state === 'swing' ? 1 : this.tell;
    const flip = f.mem.flip ? -1 : 1;
    if (w > 0.01) {
      const back = easeOut(w);
      const tw = f.state === 'swing' ? -1.35 + this.swing * 3 : -1.35 * back - 0.12 * Math.sin(t * 40) * (w > 0.75 ? 1 : 0) * 0.4;
      n.bucket.rotation.y += tw * flip;
      n.bucket.position.y += f.state === 'swing' ? 0 : -0.06 * back;
      n.bucket.rotation.x += f.state === 'swing' ? 0.18 : -0.16 * back;
      const up = f.state === 'swing' ? 0.05 : 0.1 - back * 0.35;
      n.armR.rotation.set(up, -0.3, 0);
      n.armL.rotation.set(up, 0.3, 0);
    }
    if (f.state === 'rest') {
      // carried round by its own arms, then dizzy with the brooms down
      const d = Math.exp(-f.st * 5);
      n.bucket.rotation.y += (1.65 * d + Math.sin(f.st * 9) * 0.14) * flip;
      n.bucket.rotation.x += 0.3 * (1 - d) * clamp((0.8 - f.st) * 5, 0, 1);
      const droop = 0.6 * (1 - d);
      n.armR.rotation.set(droop, -0.2, 0);
      n.armL.rotation.set(droop, 0.2, 0);
    }
    // hair last, and late
    this.hair.step(-this.turn * 0.09 + n.bucket.rotation.z, dt);
    this.hairX.step(-this.speed * 0.07 + (f.state === 'swing' ? 0.3 : 0), dt);
    n.locks.rotation.set(clamp(this.hairX.x, -0.6, 0.6), clamp(this.hair.x, -0.9, 0.9), clamp(-this.hair.x * 0.6, -0.5, 0.5));
    n.locks.scale.set(1 + Math.abs(this.hair.v) * 0.02, 1, 1 + Math.abs(this.hair.v) * 0.02);
  }
}

export const sweeper: FoeDef = staff({
  kind: 'sweeper', name: 'Sweeper', role: 'fodder', toughness: 1.75, bite: 0.1, speed: 3, r: 0.4, h: 1.35, mass: 1, cost: 1, overtime: 4, stuff: 'wood',
  view: (stage, f) => new SweeperView(stage, f),
  think(f, g, dt) {
    const h = g.hero;
    switch (f.state) {
      case 'wind': {
        stand(f);
        f.tell = Math.min(1, f.st / WIND);
        // follows you for the first half, then it's committed
        if (f.tell < 0.5) face(f, g, dt, 0.1);
        const s = signOf(f, 'hit') ?? sign(f, 'hit', g.fx.fan(f.x, f.z, f.yaw, REACH + f.r * 0.4, ARC));
        s.move(f.x, f.z, f.yaw);
        s.set(f.tell);
        if (f.tell < 1) return;
        unsign(f, 'hit');
        g.bus.emit('foeAct', { foe: f, kind: 'sweep' });
        if (g.heroInFan(f.x, f.z, f.yaw, REACH + f.r * 0.4, ARC)) {
          // swept aside, the way the brooms went
          const a = f.yaw + (f.mem.flip ? -0.9 : 0.9);
          g.hurtHero(f.bite, f, Math.sin(a), Math.cos(a), { push: 5 });
        }
        f.tell = 0;
        go(f, 'swing');
        return;
      }
      case 'swing':
        // the follow-through drags it forwards
        f.wx = Math.sin(f.yaw) * 1.8;
        f.wz = Math.cos(f.yaw) * 1.8;
        if (f.st > 0.18) go(f, 'rest');
        return;
      case 'rest':
        stand(f);
        if (f.st > 0.8) {
          go(f, 'idle');
          tired(f, g, 0.5, 1.6);
        }
        return;
      case 'close': {
        const r = g.route(f.x, f.z);
        walk(f, g, r.x, r.z, f.def.speed * 1.25, 0.4);
        face(f, g, dt, 0.1);
        if (gapTo(f, g) < 0.85 && g.land.sight(f.x, f.z, h.x, h.z) && turn(g)) {
          f.mem.flip = g.rng.chance(0.5) ? 1 : 0;
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'sweep' });
        } else if (f.st > 1.4) go(f, 'idle');
        return;
      }
      default: {
        const gap = stalk(f, g, f.def.speed, 1.5);
        face(f, g, dt, 0.16);
        if (gap < 2.2 && ready(f, g) && g.claim(f, 'melee', 2)) go(f, 'close');
      }
    }
  },
});
