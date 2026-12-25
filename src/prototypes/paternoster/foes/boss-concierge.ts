/**
 * The Concierge: the block's front desk, up on its many chair legs. A varnished booth with frosted glass, a brass bell on
 * the roof, pigeonholes behind it and two long switchboard cables for arms: one swings the master keys, one stamps.
 * The clerk is a desk lamp. When the hatch flies up, hit the lamp.
 */
import * as THREE from 'three';
import { clamp, easeOutBack, Spring, TAU } from '../core/math';
import type { Foe, FoeDef, Game } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { Rig, rigModel } from '../look/rig';
import type { Lamp, Stage } from '../look/stage';
import { BossBody, bossDef, cable, Feet, limb, local, Mind, point, Spring3, world, type Act } from './boss-kit';

const REACH = 5.2;

// ───────────────────────────── the script ─────────────────────────────

class Concierge extends Mind {
  private turn = 0;
  private side = 1;
  private lastStaff = -20;
  protected hard = 0.23;
  protected soft = 0.8;

  protected *intro(): Act {
    const { f, g } = this;
    // an ordinary desk with nobody at it
    this.go('desk');
    yield* this.wait(0.7);
    this.ding(0.35);
    this.say('Residents only after ten.');
    yield* this.wait(0.8);
    this.strike('rise', 'rise');
    yield* this.wait(1.15, () => g.rng() < 0.12 && this.burst('dust', f.x + g.rng.range(-1.6, 1.6), 0.1, f.z + g.rng.range(-1.2, 1.2), { power: 0.2, n: 2 }));
    this.thump(0.5);
    yield* this.walk(0.7);
  }

  protected *pick(): Act {
    const { g } = this;
    const n = this.turn++;
    const { d } = this.toHero();
    if (this.phase === 1) {
      // one thing at a time, then a long look at the lamp
      if (n % 3 === 0) yield* this.keys(1);
      else if (n % 3 === 1) yield* this.parcels(5);
      else yield* this.stamps(3);
      yield* this.walk(d > 5 ? 1 : 0.6);
      return;
    }
    const crew = this.adds.filter((a) => !a.dead).length;
    if (crew < 2 && g.time - this.lastStaff > (this.phase === 2 ? 22 : 18)) {
      yield* this.call();
      yield* this.walk(0.5);
      return;
    }
    const k = n % 4;
    if (k === 0) {
      yield* this.bell(this.phase === 2 ? 2 : 3);
      yield* this.keys(this.phase === 2 ? 1 : 2);
    } else if (k === 1) yield* this.stamps(this.phase === 2 ? 4 : 5);
    else if (k === 2) {
      yield* this.parcels(this.phase === 2 ? 7 : 9);
      if (this.phase === 3) yield* this.bell(2);
      else yield* this.keys(1);
    } else yield* this.stamps(this.phase === 2 ? 3 : 4);
    yield* this.walk(this.phase === 2 ? 0.7 : 0.45);
  }

  protected *change(phase: number): Act {
    const { f } = this;
    f.mem.hatch = 0;
    this.strike('fume', 'fume');
    this.say(phase === 2 ? 'Your complaint has been received.' : 'This desk does not close.');
    this.burst('glass', f.x, 2.6, f.z, { power: 0.9, n: 14 });
    this.burst('paper', f.x, 3.4, f.z, { power: 0.8, n: 14 });
    this.thump(0.6);
    yield* this.wait(0.9);
    yield* this.bell(phase);
  }

  protected tick(dt: number): void {
    const { f, g } = this;
    if (this.phase === 3 && !f.dead && g.rng() < dt * 1.6) this.burst('paper', f.x, 3.3, f.z, { power: 0.25, n: 1 });
  }

  protected end(): void {
    const { f, g } = this;
    const at = (s: number, fn: () => void) => g.after(s, fn);
    this.say('Back in five minutes.');
    at(0.45, () => this.ding(0.3));
    at(0.8, () => {
      this.thump(0.75);
      this.burst('dust', f.x, 0.2, f.z, { power: 0.9, n: 16 });
      this.burst('chip', f.x, 0.8, f.z, { power: 0.8, n: 12 });
    });
    at(1.15, () => {
      this.ding(0.2);
      this.burst('paper', f.x, 2, f.z, { power: 1, n: 20 });
      this.burst('glass', f.x, 1.4, f.z, { power: 0.8, n: 14 });
    });
    at(1.7, () => {
      this.thump(0.45);
      this.burst('chip', f.x, 0.8, f.z, { power: 0.9, n: 14 });
      g.fx.mark('bolts', f.x, f.z, 2.6);
    });
  }

  // ─────────────── movement ───────────────

  /** Scuttle about at arm's length for a while. */
  private *walk(seconds: number): Act {
    const { f, g } = this;
    this.go('walk');
    const speed = this.phase === 3 ? 3.1 : this.phase === 2 ? 2.5 : 2;
    yield* this.wait(seconds, (dt) => {
      const h = this.toHero();
      this.face(dt, 2.6);
      const out = clamp((h.d - 3.4) / 1.2, -0.7, 1);
      const r = h.d > 6 ? g.route(f.x, f.z) : { x: h.dx, z: h.dz };
      // and it doesn't like corners
      const cx = clamp((this.room.x - f.x) * 0.16, -1.2, 1.2);
      const cz = clamp((this.room.z - f.z) * 0.16, -1.2, 1.2);
      f.wx = r.x * out * speed + h.dz * 0.7 * this.side + cx;
      f.wz = r.z * out * speed - h.dx * 0.7 * this.side + cz;
      this.trample(f.x, f.z, f.r + 0.25);
    });
    f.wx = f.wz = 0;
  }

  // ─────────────── attacks ───────────────

  /** The master keys go round the booth, all of the front and most of the sides. */
  private *keys(times: number): Act {
    const { f, g } = this;
    // get within reach first, but don't chase for ever
    if (this.toHero().d > REACH + 0.6) yield* this.walk(0.8);
    for (let i = 0; i < times; i++) {
      const side = (f.mem.side = this.side = -this.side);
      const m = this.mark(g.fx.fan(f.x, f.z, f.yaw, REACH, 210));
      yield* this.wind('keysUp', 'keys', i ? 0.62 : this.phase === 3 ? 1 : 1.15, [m], (k, dt) => {
        if (k < 0.65) this.face(dt, 2.2);
        m.move(f.x, f.z, f.yaw);
      });
      this.strike('keys', 'keys');
      g.fx.slash(f.x, f.y + 0.7, f.z, f.yaw, REACH, 200, 0xffe2b0, side > 0);
      let hit = false;
      // with the width of the bunch, this ends where the drawn fan does
      const from = 1.45;
      const lit = new Set<number>();
      yield* this.wait(0.27, (_dt, k) => {
        const a = (f.mem.arc = (from - 2 * from * k) * side);
        const yaw = f.yaw + a;
        if (!hit && g.heroInFan(f.x, f.z, yaw + 0.2 * side, REACH - 0.15, 44)) hit = this.bite(1, f.x, f.z, { push: 10 });
        const n = Math.floor(k * 6);
        if (!lit.has(n)) {
          lit.add(n);
          this.burst('spark', f.x + Math.sin(yaw) * 4.7, 0.25, f.z + Math.cos(yaw) * 4.7, { power: 0.35, n: 3, dx: -Math.cos(yaw) * side, dz: Math.sin(yaw) * side });
        }
      });
      this.thump(0.4);
      this.go('keysDone');
      yield* this.wait(i < times - 1 ? 0.3 : 0.55);
    }
    if (this.phase < 3 || times > 1) yield* this.lookOut(this.phase === 1 ? 2 : 2.1);
  }

  /** Undelivered post, all of it. */
  private *parcels(n: number): Act {
    const { f, g } = this;
    yield* this.wind('parcelsUp', 'parcels', 0.85, [], (_k, dt) => this.face(dt, 2));
    this.strike('parcels', 'parcels');
    const h = g.hero;
    for (let i = 0; i < n; i++) {
      const lead = i % 3 === 0 ? 0 : 0.75;
      const a = g.rng.range(0, TAU);
      const off = i % 3 === 2 ? g.rng.range(1.8, 3.2) : g.rng.range(0, 0.7);
      const p = this.inside(h.x + h.vx * lead + Math.sin(a) * off, h.z + h.vz * lead + Math.cos(a) * off, 1);
      f.mem.toss = g.time;
      const from = world(f, g.rng.range(-0.8, 0.8), 3.7, -0.4);
      this.fall({
        x: p.x, z: p.z, r: 1.25, time: 1.15, bite: 0.85, from, apex: 2.6, geometry: parcel(i),
        then: (x, z) => {
          this.burst('paper', x, 0.4, z, { power: 0.5, n: 7 });
          this.burst('dust', x, 0.2, z, { power: 0.3, n: 4 });
          g.bus.emit('foeAct', { foe: f, kind: 'parcel' });
          this.thump(0.22, x, z);
        },
      });
      g.bus.emit('foeAct', { foe: f, kind: 'toss' });
      yield* this.wait(this.phase === 1 ? 0.26 : 0.19, (dt) => this.face(dt, 2));
    }
    this.go('walk');
    yield* this.wait(0.5, (dt) => this.face(dt, 2));
  }

  /** Rings of sound. Stand still and be counted, or dodge through. */
  private *bell(rings: number): Act {
    const { f, g } = this;
    const m = this.mark(g.fx.circle(f.x, f.z, 2.6));
    yield* this.wind('bellUp', 'bell', 0.95, [m], (_k, dt) => {
      this.face(dt, 1);
      m.move(f.x, f.z);
    });
    for (let i = 0; i < rings; i++) {
      this.strike('bell', 'bell');
      this.ding(0.45);
      if (!i && g.heroIn(f.x, f.z, 2.4)) this.bite(0.8, f.x, f.z);
      this.wave(f.x, f.z, { r: 1.8, end: 11.5, speed: 6, bite: 0.75 });
      // a dodge takes this long to come back: one ring, one dodge
      yield* this.wait(i < rings - 1 ? 1.55 : 0.4);
    }
  }
  private ding(power: number): void {
    const { f, g } = this;
    f.mem.ding = g.time;
    g.bus.emit('foeAct', { foe: f, kind: 'ding' });
    g.fx.ring(f.x, f.z, 2.4, 0xffe0a0, 0.45);
    this.thump(power * 0.7);
  }

  /** Sign here. And here. And here. */
  private *stamps(n: number): Act {
    const { f, g } = this;
    const h = g.hero;
    this.say('Sign here. And here. And here.');
    this.go('stampUp');
    const step = this.phase === 3 ? 0.5 : 0.6;
    const warn = 0.95;
    const spots: { x: number; z: number; r: number; at: number; t: ReturnType<Game['fx']['circle']> | null }[] = [];
    for (let i = 0; i < n; i++) spots.push({ x: 0, z: 0, r: i === n - 1 ? 2.3 : 1.55, at: 0.35 + i * step + warn + (i === n - 1 ? 0.35 : 0), t: null });
    g.bus.emit('tell', { foe: f, kind: 'stamp' });
    let done = 0;
    const end = spots[n - 1].at + 0.02;
    yield* this.wait(end, (dt, kk) => {
      const now = kk * end;
      if (done < n) {
        this.face(dt, 1.6);
        const cur = spots[done];
        for (const [i, s] of spots.entries()) {
          if (!s.t && now >= s.at - warn && i >= done) {
            // where you are, then where you're going, so walking a curve beats it
            const lead = i === 0 ? 0 : 0.55;
            const p = this.inside(h.x + h.vx * lead, h.z + h.vz * lead, 1.2);
            s.x = p.x;
            s.z = p.z;
            s.t = this.mark(g.fx.circle(s.x, s.z, s.r));
          }
          if (s.t && i >= done) s.t.set(clamp(1 - (s.at - now) / warn, 0, 1));
        }
        // the stamp hangs over whichever is next, and rises before it falls
        f.mem.tx = cur.t ? cur.x : h.x;
        f.mem.tz = cur.t ? cur.z : h.z;
        const left = cur.at - now;
        f.mem.stamp = left < 0.09 ? 1 - left / 0.09 : 0;
        f.tell = clamp(1 - left / step, 0, 1);
        if (left <= 0) {
          this.unmark(cur.t!);
          cur.t = null;
          f.mem.stamp = 1;
          f.mem.pad = cur.r;
          this.strike('stampUp', 'stamp');
          if (g.heroIn(cur.x, cur.z, cur.r - 0.2)) this.bite(done === n - 1 ? 1.15 : 0.9, cur.x, cur.z);
          this.trample(cur.x, cur.z, cur.r);
          if (cur.r > 2) g.fx.mark('scratch', cur.x, cur.z, 1);
          this.burst('dust', cur.x, 0.15, cur.z, { power: 0.5, n: 8 });
          this.thump(done === n - 1 ? 0.65 : 0.38, cur.x, cur.z);
          done++;
        }
      }
    });
    f.tell = 0;
    // the last one is stuck to the form
    yield* this.lookOut(this.phase === 3 ? 2.3 : 2.6, 'stuck');
    f.mem.stamp = 0;
  }

  /** "Staff!" The hatch opens to let them out, which is your chance. */
  private *call(): Act {
    const { f, g } = this;
    this.lastStaff = g.time;
    this.say('I will call somebody.', false);
    yield* this.wind('callUp', 'call', 0.8, [], (_k, dt) => this.face(dt, 1.5));
    this.ding(0.3);
    this.open = 2.2;
    f.mem.hatch = 1;
    this.strike('call', 'staff');
    const [x, , z] = world(f, 0, 0, 1.5);
    this.staff('meter', this.phase === 2 ? 3 : 2, x, z, f.yaw);
    yield* this.wait(0.35);
    this.staff('sweeper', this.phase === 2 ? 1 : 2, x, z, f.yaw);
    yield* this.wait(1.85);
    f.mem.hatch = 0;
  }

  private *lookOut(seconds: number, state = 'out'): Act {
    this.f.mem.hatch = 1;
    yield* this.rest(state, seconds, 'hatch');
    this.f.mem.hatch = 0;
    this.g.bus.emit('foeAct', { foe: this.f, kind: 'shut' });
    this.go('walk');
    yield* this.wait(0.3);
  }
}

const parcels: THREE.BufferGeometry[] = [];
function parcel(i: number): THREE.BufferGeometry {
  if (!parcels.length)
    for (const [w, h, d, c, t] of [[0.75, 0.55, 0.6, 0xb98a54, 0xe8dcc0], [0.5, 0.5, 0.85, 0xc9b28a, 0x8a3b34], [0.95, 0.3, 0.6, 0xa87844, 0xe8dcc0]] as const) {
      const s = new Shape();
      s.box(w, h, d, { color: c, tile: 'cardboard' }).box(w + 0.03, h + 0.03, 0.1, { color: t, tile: 'paper' }).box(0.1, h + 0.03, d + 0.03, { color: t, tile: 'paper' });
      s.quad([-0.14, h / 2 + 0.025, 0.24], [0.2, h / 2 + 0.025, 0.24], [0.2, h / 2 + 0.025, 0.06], [-0.14, h / 2 + 0.025, 0.06], { color: 0xf0ead8, tile: 'notice', uv: 0 });
      parcels.push(s.build());
    }
  return parcels[i % parcels.length];
}

// ───────────────────────────── the body ─────────────────────────────

const WOOD = 0x6b3d25;
const WOOD_LIT = 0x9c6840;
const CREAM = 0xd9cfb4;
const BLUE = 0x7d95a6;
const BRASS = 0xd9ac4e;
const DARK = 0x1c1518;
const LEGS = 8;
const THIGH = 0.95;
const SHIN = 1.5;
/** Hips under the edge of the booth, feet well outside it. */
const HIP: V3[] = [];
const TOE: V3[] = [];
for (let i = 0; i < LEGS; i++) {
  const a = ((i + 0.5) / LEGS) * TAU;
  HIP.push([Math.sin(a) * 1.12, 0.02, Math.cos(a) * 0.62]);
  TOE.push([Math.sin(a) * 2.25, 0, Math.cos(a) * 1.72]);
}

function build() {
  const booth = new Shape()
    .box(2.5, 0.95, 1.4, { at: [0, 0.5, 0], color: WOOD, top: WOOD_LIT, tile: 'plank' })
    .box(0.72, 0.6, 0.06, { at: [-0.8, 0.5, 0.71], color: 0x4a2a1c, top: 0x5d3724, tile: 'plank' })
    .box(0.72, 0.6, 0.06, { at: [0.8, 0.5, 0.71], color: 0x4a2a1c, top: 0x5d3724, tile: 'plank' })
    .box(2.6, 0.12, 1.5, { at: [0, 0.03, 0], color: DARK, tile: 'rubber' })
    // the counter, with a brass lip
    .box(2.9, 0.1, 1.85, { at: [0, 1.02, 0.18], color: 0x35211a, top: 0x4c3024, tile: 'plank' })
    .box(2.94, 0.06, 0.06, { at: [0, 1.03, 1.11], color: BRASS, tile: 'chrome' })
    // the dark inside
    .box(2.2, 0.9, 0.9, { at: [0, 1.52, -0.2], color: DARK, tile: 'void' })
    // frosted panes either side of the hatch, and down the ends
    .box(0.42, 0.86, 0.05, { at: [-0.94, 1.52, 0.6], color: 0xb9c6bc, top: 0xd8dccb, tile: 'glass', glow: 0.35 })
    .box(0.42, 0.86, 0.05, { at: [0.94, 1.52, 0.6], color: 0xb9c6bc, top: 0xd8dccb, tile: 'glass', glow: 0.35 })
    .box(0.05, 0.86, 1.05, { at: [-1.17, 1.52, 0], color: 0xa9b8b2, top: 0xccd4c6, tile: 'glass', glow: 0.3 })
    .box(0.05, 0.86, 1.05, { at: [1.17, 1.52, 0], color: 0xa9b8b2, top: 0xccd4c6, tile: 'glass', glow: 0.3 })
    .box(0.1, 1, 0.1, { at: [-1.2, 1.5, 0.62], color: WOOD_LIT, tile: 'plank' })
    .box(0.1, 1, 0.1, { at: [1.2, 1.5, 0.62], color: WOOD_LIT, tile: 'plank' })
    .box(0.1, 1, 0.1, { at: [-0.7, 1.5, 0.63], color: WOOD_LIT, tile: 'plank' })
    .box(0.1, 1, 0.1, { at: [0.7, 1.5, 0.63], color: WOOD_LIT, tile: 'plank' })
    .box(2.5, 1, 0.12, { at: [0, 1.5, -0.62], color: WOOD, top: WOOD_LIT, tile: 'plank' })
    // roof: blue gloss with a cream edge, so it reads from above
    .box(2.95, 0.16, 1.95, { at: [0, 2.06, 0.05], color: CREAM, tile: 'enamel' })
    .box(2.7, 0.12, 1.7, { at: [0, 2.19, 0.05], color: 0x64798a, top: BLUE, tile: 'enamel', taper: 0.94 })
    // the switchboard on its right-hand end
    .box(0.12, 0.7, 0.95, { at: [-1.32, 0.52, 0], color: 0x2c2a30, top: 0x3e3b42, tile: 'plate' })
    .box(0.05, 0.1, 0.1, { at: [-1.39, 0.7, 0.25], color: 0xffc070, tile: 'plain', glow: 1 })
    .box(0.05, 0.1, 0.1, { at: [-1.39, 0.4, 0.1], color: 0xffc070, tile: 'plain', glow: 1 });

  // notices on the back, where people queue
  for (const [x, y, w, h, c, r] of [[-0.7, 1.5, 0.42, 0.54, 0xefe6cc, 0.06], [0.05, 1.42, 0.5, 0.36, 0xe0b44a, -0.05], [0.75, 1.56, 0.36, 0.5, 0xd8dcd0, 0.1]] as const)
    booth.geo(new THREE.PlaneGeometry(w, h), { at: [x, y, -0.69], rot: [0, Math.PI, r], color: c, tile: 'notice', uv: 0 });

  const bell = new Shape()
    .lathe([[0.62, 0], [0.6, 0.14], [0.46, 0.38], [0.2, 0.5], [0.001, 0.53]], { color: 0xb07f2c, top: 0xf2d487, tile: 'chrome', sides: 9 })
    .cyl(0.68, 0.7, 0.08, { at: [0, 0.0, 0], color: 0x3a2a22, tile: 'plain', sides: 9 });
  const plunger = new Shape().cyl(0.11, 0.09, 0.24, { color: 0xe8e2cf, tile: 'enamel', sides: 6 });

  const holes = new Shape().box(2.35, 0.95, 0.42, { at: [0, 0.5, 0], color: WOOD, top: WOOD_LIT, tile: 'plank' }).box(2.5, 0.08, 0.54, { at: [0, 1, 0], color: 0x4a2a1c, top: 0x7a4c30, tile: 'plank' });
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 5; c++) {
      const x = (c - 2) * 0.45;
      const y = 0.28 + r * 0.44;
      holes.quad([x - 0.19, y - 0.18, 0.215], [x + 0.19, y - 0.18, 0.215], [x + 0.19, y + 0.18, 0.215], [x - 0.19, y + 0.18, 0.215], { color: DARK, tile: 'plain' });
      if ((r * 5 + c * 3) % 4 !== 1) holes.geo(new THREE.PlaneGeometry(0.24, 0.28), { at: [x + 0.03, y - 0.02, 0.26], rot: [-0.3, 0, c % 2 ? 0.25 : -0.15], color: [0xf4ecd4, 0xc99a64, 0xe0d0a8][(r + c) % 3], tile: 'paper' });
    }
  const hatch = new Shape()
    .box(1.3, 0.84, 0.05, { color: 0xcfd6c4, top: 0xf0e8cc, tile: 'glass', glow: 0.55 })
    .box(1.36, 0.09, 0.09, { at: [0, -0.4, 0.01], color: BRASS, tile: 'chrome' })
    .box(0.05, 0.8, 0.07, { color: WOOD_LIT, tile: 'plank' });
  // the clerk: a desk lamp with a lot of shade
  const lamp = new Shape()
    .cyl(0.12, 0.44, 0.36, { at: [0, 0.06, 0.1], rot: [1.35, 0, 0], color: 0x9c3f34, top: 0x7a2e28, tile: 'enamel', sides: 8 })
    .ball(0.27, { at: [0, 0.02, 0.24], color: 0xfff0c4, glow: 1, seg: 6, tile: 'plain' })
    .cyl(0.045, 0.045, 0.5, { at: [0, -0.2, -0.05], color: BRASS, tile: 'chrome', sides: 4 });
  const neck = new Shape().cyl(0.05, 0.05, 1, { at: [0, -0.5, 0], color: BRASS, tile: 'chrome', sides: 4, open: true });
  const sign = new Shape()
    .box(1.75, 0.36, 0.07, { at: [0, -0.2, 0], color: 0x2c2a30, top: 0x3a3840, tile: 'plain' })
    .box(1.6, 0.24, 0.03, { at: [0, -0.2, 0.04], color: CREAM, tile: 'sign', uv: 0 });
  const hooks = new Shape();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.24;
    hooks.card(0.07, 0.36 + (i % 2) * 0.08, { at: [x, -0.24, 0], color: BRASS, tile: 'plain' }).card(0.17, 0.15, { at: [x, -0.08, 0.01], color: 0xc8983e, tile: 'plain' });
  }
  const seg = (c: number) => new Shape().cyl(0.085, 0.085, 1, { at: [0, -0.5, 0], color: c, tile: 'cable', sides: 5, open: true });
  const ring = new Shape().torus(0.5, 0.075, { at: [0, -0.5, 0], color: 0xc9cdc4, tile: 'steel', seg: 9, sides: 4 });
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.62;
    const x = Math.sin(a) * 0.55;
    const y = -0.5 - Math.cos(a) * 0.55;
    const k = new Shape()
      .box(0.34, 0.28, 0.07, { at: [0, -0.12, 0], color: i % 2 ? BRASS : 0xb9beb6, tile: 'steel' })
      .box(0.09, 0.75, 0.07, { at: [0, -0.55, 0], color: i % 2 ? BRASS : 0xb9beb6, tile: 'steel' })
      .box(0.24, 0.13, 0.07, { at: [0.12, -0.84, 0], color: i % 2 ? BRASS : 0xb9beb6, tile: 'steel' });
    ring.add(k, { at: [x, y + 0.1, i % 2 ? 0.06 : -0.06], rot: [0, 0, a] });
  }
  // rubber stamp: a turned handle on a slab, ink underneath
  const stamp = new Shape()
    .ball(0.26, { at: [0, -0.2, 0], color: 0x8a5230, top: 0xc48a58, tile: 'plank', seg: 6 })
    .cyl(0.13, 0.22, 0.5, { at: [0, -0.62, 0], color: 0x7a4628, top: 0xb87a4a, tile: 'plank', sides: 6 })
    .box(1.35, 0.3, 1, { at: [0, -0.98, 0], color: 0x5d3420, top: 0x9a6238, tile: 'plank' })
    .box(1.45, 0.16, 1.1, { at: [0, -1.2, 0], color: 0xb23a3e, top: 0x6e2430, tile: 'rubber' });
  const plug = (c: number) => new Shape().tube([[0, 0, 0], [0, -0.35, -0.12], [0, -0.8, -0.05]], 0.055, { color: c, tile: 'cable', sides: 4, steps: 3 }).cyl(0.07, 0.05, 0.22, { at: [0, -0.9, -0.05], color: BRASS, tile: 'chrome', sides: 5 });

  const top = rigModel({
    booth: { at: [0, 1.25, 0], shape: booth },
    bell: { parent: 'booth', at: [0.35, 2.27, 0.3], shape: bell },
    plunger: { parent: 'bell', at: [0, 0.6, 0], shape: plunger },
    holes: { parent: 'booth', at: [0, 2.2, -0.5], shape: holes },
    hatch: { parent: 'booth', at: [0, 1.52, 0.66], shape: hatch },
    neck: { parent: 'booth', at: [0, 1.1, 0.1], shape: neck },
    lamp: { parent: 'booth', at: [0, 1.5, 0.2], shape: lamp },
    sign: { parent: 'booth', at: [0, 2.32, 1.02], shape: sign },
    hooksL: { parent: 'booth', at: [-0.8, 0.96, 1.13], shape: hooks },
    hooksR: { parent: 'booth', at: [0.8, 0.96, 1.13], shape: hooks },
    plugL: { parent: 'booth', at: [-1.36, 0.45, -0.3], shape: plug(0x8c3f3a) },
    plugR: { parent: 'booth', at: [-1.36, 0.3, 0.3], shape: plug(0xd0c6ac) },
    a1: { shape: seg(0xcfc4a6) },
    a2: { shape: seg(0xcfc4a6) },
    a3: { shape: seg(0xcfc4a6) },
    a4: { shape: seg(0xcfc4a6) },
    ring: { shape: ring },
    b1: { shape: seg(0x8c3f3a) },
    b2: { shape: seg(0x8c3f3a) },
    b3: { shape: seg(0x8c3f3a) },
    b4: { shape: seg(0x8c3f3a) },
    stamp: { shape: stamp },
  });

  // chairs from every office in the block: turned beech, steel tube, painted
  const parts: Record<string, { shape: Shape }> = {};
  for (let i = 0; i < LEGS; i++) {
    const steel = i % 3 === 1;
    const c = steel ? 0xaeb4ae : i % 3 === 0 ? 0xd0a468 : 0x8f5a36;
    const t = steel ? 'steel' : 'plank';
    parts[`t${i}`] = { shape: new Shape().box(0.17, THIGH, 0.17, { at: [0, -THIGH / 2, 0], color: c, tile: t, taper: 1.25 }) };
    parts[`s${i}`] = {
      shape: steel
        ? new Shape().cyl(0.09, 0.075, SHIN, { at: [0, -SHIN / 2, 0], color: c, tile: t, sides: 5 }).cyl(0.13, 0.15, 0.2, { at: [0, -SHIN + 0.08, 0], color: 0x26242a, tile: 'rubber', sides: 5 })
        : new Shape().lathe([[0.055, -SHIN], [0.12, -SHIN + 0.35], [0.07, -SHIN + 0.5], [0.13, -0.5], [0.1, 0.06]], { color: c, top: c, tile: t, sides: 5 }),
    };
  }
  return { top, legs: rigModel(parts) };
}
let models: ReturnType<typeof build> | null = null;

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const v4 = new THREE.Vector3();

class Booth extends BossBody {
  private r;
  private l;
  private feet = new Feet(TOE, { stride: 0.75, time: 0.15, lift: 0.55, groups: 2 });
  private up = new Spring(0.06, 90, 11);
  private lean = new Spring(0, 90, 9);
  private roll = new Spring(0, 70, 7);
  private twist = new Spring(0, 90, 11);
  private hatch = new Spring(0, 260, 17);
  private out = new Spring(0, 130, 11);
  private keys = new Spring3(2, 1.6, 0.6, 90, 10);
  private pad = new Spring3(-2, 1.4, 0.7, 90, 11);
  private sway = new Spring(0, 60, 4);
  private swayZ = new Spring(0, 60, 4);
  private glow: Lamp;
  private step = 0;

  constructor(stage: Stage, f: Foe) {
    super(stage, f);
    models ??= build();
    this.r = this.own(new Rig(models.top, stage));
    this.l = this.own(new Rig(models.legs, stage));
    this.glow = this.lamp(6.5, 0xffb868);
  }

  pose(f: Foe, dt: number, t: number): void {
    if (f.dead) return this.die(f, dt, t);
    const m = f.mem;
    const s = f.state;
    const n = this.r.node;
    this.r.reset();
    this.l.reset();
    const ph = m.phase ?? 1;
    const hot = clamp(1 - f.st / 0.3, 0, 1);
    const tell = f.tell;

    // ── where everything wants to be ──
    let up = 1.28;
    let lean = 0;
    let roll = ph === 3 ? 0.07 : 0;
    let twist = 0;
    let shake = 0;
    const side = m.side ?? 1;
    const kx = 2.05;
    let K: V3 = [kx + 0.2, 0.95 + 0.06 * Math.sin(t * 2.1), 0.9];
    let P: V3 = [-kx - 0.15, 1.5 + 0.06 * Math.sin(t * 1.7 + 1), 1];
    let kStiff = 90;
    let pStiff = 90;
    let legsOut = LEGS;
    if (s === 'desk') {
      up = 0.02;
      legsOut = 0;
      K = [1.45, 0.75, 0.5];
      P = [-1.45, 0.75, 0.4];
    } else if (s === 'rise') {
      // legs come out one at a time, and the desk lurches up on each
      legsOut = Math.min(LEGS, Math.floor(f.st / 0.09) + 1);
      up = 0.1 + 1.28 * clamp((f.st - 0.45) / 0.4, 0, 1);
      roll = Math.sin(f.st * 19) * 0.09 * clamp(1.2 - f.st, 0, 1);
    } else if (s === 'keysUp') {
      // winds itself up like a hammer thrower
      twist = 0.75 * side * tell;
      lean = -0.1 * tell;
      up = 1.28 - 0.2 * tell;
      const a = 2.1 * side;
      K = [Math.sin(a) * 2.9, 1.6 + 0.9 * tell, Math.cos(a) * 2.9];
      P = [-kx * side * 0.9, 1.1, 1.1];
      kStiff = 70;
      if (tell > 0.75) shake = 0.02;
    } else if (s === 'keys') {
      twist = -1.05 * side;
      lean = 0.12;
      up = 1.05;
    } else if (s === 'keysDone') {
      twist = -0.75 * side * hot;
      lean = 0.16 * hot;
      const a = (m.arc ?? 0) - 0.5 * side;
      K = [Math.sin(a) * 3.2, 0.3, Math.cos(a) * 3.2];
      kStiff = 50;
    } else if (s === 'parcelsUp') {
      lean = -0.26 * tell;
      up = 1.28 - 0.35 * tell;
      shake = 0.02 * tell;
    } else if (s === 'parcels') {
      lean = 0.16 - 0.3 * clamp((t - (m.toss ?? 0)) / 0.18, 0, 1);
    } else if (s === 'bellUp') {
      up = 1.28 - 0.62 * tell;
      P = [0.35, 5.2 + 0.7 * tell, 0.5];
      pStiff = 110;
    } else if (s === 'bell') {
      up = 1.28 - 0.25 * hot;
      P = [0.35, 4.45 + 1 * clamp(f.st / 0.5, 0, 1), 0.4];
      pStiff = 700;
    } else if (s === 'stampUp') {
      lean = 0.08;
      twist = 0.2;
    } else if (s === 'stuck') {
      // heaving at it
      const heave = Math.max(0, Math.sin(f.st * 7.5));
      lean = 0.12 - 0.24 * heave;
      up = 0.95 + 0.12 * heave;
      roll += Math.sin(f.st * 3.7) * 0.05;
    } else if (s === 'out' || s === 'call') {
      up = 0.72 + 0.03 * Math.sin(t * 9);
      lean = 0.2;
      roll += Math.sin(t * 2.6) * 0.05;
      K = [2.3, 0.35, 1.2];
      P = [-2.3, 0.85, 1.1];
    } else if (s === 'callUp') {
      up = 1.28 + 0.15 * tell;
      lean = -0.12 * tell;
    } else if (s === 'fume') {
      shake = 0.05 * clamp(1 - f.st, 0, 1);
      up = 1.05;
      lean = -0.18;
      K = [3, 2.6, 0.4];
      P = [-3, 2.8, 0.4];
    }
    const speed = Math.hypot(f.vx, f.vz);
    const y = this.up.step(up, dt);
    const c = Math.cos(f.yaw);
    const sn = Math.sin(f.yaw);
    const vx = f.vx * c - f.vz * sn;
    const vz = f.vx * sn + f.vz * c;
    n.booth.position.set(Math.sin(t * 71) * shake, y + Math.sin(t * 13) * 0.03 * Math.min(1, speed), Math.sin(t * 83 + 1) * shake);
    n.booth.rotation.set(this.lean.step(lean + vz * 0.035 + f.ouch * 0.05, dt), this.twist.step(twist, dt), this.roll.step(roll - vx * 0.035, dt));

    // ── roof furniture, all a beat late ──
    const ding = clamp(1 - (t - (m.ding ?? -9)) / 0.5, 0, 1);
    n.bell.rotation.set(Math.sin(t * 34) * 0.12 * ding, 0, Math.cos(t * 29) * 0.12 * ding);
    n.bell.scale.set(1 + 0.12 * ding, 1 - 0.18 * ding, 1 + 0.12 * ding);
    n.plunger.position.y = 0.6 - 0.12 * ding;
    const toss = clamp(1 - (t - (m.toss ?? -9)) / 0.18, 0, 1);
    const load = s === 'parcelsUp' ? tell : 0;
    n.holes.rotation.x = -0.32 * load + 0.3 * toss + (load > 0 ? Math.sin(t * 60) * 0.02 : 0);
    n.holes.position.y = 2.2 + 0.1 * load;
    n.holes.rotation.z = ph === 3 ? -0.09 : 0;
    const sw = this.sway.step(clamp(-vx * 0.09 + this.twist.v * 0.12, -0.9, 0.9), dt);
    const swz = this.swayZ.step(clamp(-vz * 0.09 - this.lean.v * 0.12, -0.9, 0.9), dt);
    for (const k of ['hooksL', 'hooksR'] as const) n[k].rotation.set(Math.max(-0.1, swz), 0, sw);
    n.plugL.rotation.set(swz * 1.4, 0, sw - 0.15);
    n.plugR.rotation.set(swz * 1.7, 0.6, sw - 0.1);
    // the sign loses a screw in the second phase
    n.sign.rotation.set(-0.55, 0, ph >= 2 ? -0.42 + sw * 0.6 : 0);
    if (ph >= 2) n.sign.position.set(-0.1, 2.2, 1.06);

    // ── hatch and lamp ──
    const open = this.hatch.step(m.hatch ?? 0, dt);
    n.hatch.position.y = 1.52 + 0.98 * open + (ph === 3 && open < 0.3 ? 0.16 : 0);
    n.hatch.position.z = 0.66 + 0.42 * Math.max(0, open);
    n.hatch.rotation.x = -0.95 * open;
    if (ph === 3) n.hatch.rotation.z = 0.09;
    const out = this.out.step(m.hatch ?? 0, dt);
    const dizzy = s === 'out' || s === 'stuck' ? 1 : 0;
    n.lamp.position.set(Math.sin(t * 5.1) * 0.16 * dizzy * out, 1.52 + Math.sin(t * 7.3) * 0.05 * dizzy, 0.12 + 1.12 * out);
    n.lamp.rotation.set(0.25 * out + Math.sin(t * 6.3) * 0.15 * dizzy, Math.sin(t * 5.1 + 0.6) * 0.35 * dizzy, Math.sin(t * 4.3) * 0.25 * dizzy);
    n.neck.position.set(0, 1.12, -0.1);
    v1.subVectors(n.lamp.position, n.neck.position);
    point(n.neck, v1.x, v1.y - 0.15, v1.z);
    n.neck.scale.y = Math.max(0.2, v1.length() - 0.1);

    // ── arms ──
    n.booth.updateMatrix();
    if (s === 'keys') {
      const a = m.arc ?? 0;
      this.keys.hold(Math.sin(a) * (REACH - 1.35), 0.95, Math.cos(a) * (REACH - 1.35), dt);
    } else this.keys.step(K[0], K[1], K[2], dt, kStiff, 9);
    const kp = this.keys.p;
    n.ring.position.copy(kp);
    const kv = this.keys.v;
    // keys stream outwards when swung and hang when not
    const fling = clamp(Math.hypot(kv[0], kv[2]) / 12, 0, 1);
    const kr = Math.hypot(kp.x, kp.z) || 1;
    point(n.ring, (kp.x / kr) * fling * 1.6 - kv[0] * 0.02, -1 + fling * 0.82, (kp.z / kr) * fling * 1.6 - kv[2] * 0.02);
    n.ring.rotateY(0.5 + Math.sin(t * 1.9) * 0.2);
    v1.set(1.28, 1.35, 0.1).applyMatrix4(n.booth.matrix);
    v2.addVectors(v1, kp).multiplyScalar(0.5);
    v2.y += kr > 3 ? 0.1 : -0.35;
    v2.x += kp.x > 0 ? 0.5 : 0;
    cable([n.a1, n.a2, n.a3, n.a4], v1, kp, v2);

    if (s === 'stampUp' || s === 'stuck') {
      const q = local(f, m.tx ?? f.x + 2, f.y, m.tz ?? f.z + 3, v3);
      const slam = m.stamp ?? 0;
      if (slam > 0 || s === 'stuck') this.pad.hold(q.x, 4 - 2.7 * slam + (s === 'stuck' ? Math.max(0, Math.sin(f.st * 7.5)) * 0.06 : 0), q.z, dt);
      else this.pad.step(q.x, 3.3 + 1.2 * tell, q.z, dt, 170, 20);
    } else this.pad.step(P[0], P[1], P[2], dt, pStiff, pStiff > 300 ? 40 : 11);
    const pp = this.pad.p;
    const pv = this.pad.v;
    n.stamp.position.copy(pp);
    n.stamp.rotation.set(clamp(pv[2] * 0.02, -0.5, 0.5), Math.atan2(pp.x, pp.z) * 0.5, clamp(-pv[0] * 0.02, -0.5, 0.5));
    v1.set(-1.28, 1.35, 0.1).applyMatrix4(n.booth.matrix);
    v2.addVectors(v1, pp).multiplyScalar(0.5);
    const far = Math.hypot(pp.x - v1.x, pp.z - v1.z);
    v2.y = Math.max(v1.y, pp.y) + 0.5 + far * 0.06;
    v2.x -= far < 2 ? 0.5 : 0;
    cable([n.b1, n.b2, n.b3, n.b4], v1, v4.copy(pp), v2);

    this.walk(f, dt, legsOut);
    this.light(f, m.hatch ?? 0, dt, t);
    this.finish(dt);
  }

  private walk(f: Foe, dt: number, out: number): void {
    const n = this.r.node;
    const l = this.l.node;
    const low = 1 + clamp(1.28 - n.booth.position.y, 0, 1.2) * 0.22;
    this.feet.step(f, dt, low, () => this.step++, this.f.enc ? 0 : 1);
    n.booth.updateMatrix();
    for (let i = 0; i < LEGS; i++) {
      const p = this.feet.at[i];
      const hip = v1.set(...HIP[i]).applyMatrix4(n.booth.matrix);
      const foot = local(f, p.x, f.y + p.y, p.z, v2);
      const pole = v3.set(HIP[i][0], 1.3, HIP[i][2] * 1.6).normalize();
      limb(l[`t${i}`], l[`s${i}`], hip, foot, THIGH, SHIN, pole);
      const k = i < out ? 1 : 0.001;
      l[`t${i}`].scale.setScalar(k);
      l[`s${i}`].scale.setScalar(k);
    }
  }
  private light(f: Foe, open: number, dt: number, t: number): void {
    const [x, y, z] = world(f, 0, this.r.node.booth.position.y + 1.5, 1.2 + open);
    Object.assign(this.glow, { x, y, z });
    const goal = f.state === 'desk' ? 0.05 : open ? 1.25 : 0.55;
    this.glow.on += (goal - this.glow.on) * Math.min(1, dt / 0.12);
    void t;
  }

  /** The legs give up, the desk comes down, the fittings go everywhere, the lamp rolls out and dims. */
  private die(f: Foe, dt: number, t: number): void {
    const n = this.r.node;
    const l = this.l.node;
    const s = f.st;
    const root = this.r.object;
    const L = this.loose;
    if (s > 0.12) {
      L.off(root, n.ring, [3, 5, 2], [3, 5, 4], 0.35);
      L.off(root, n.stamp, [-3, 4, 1], [4, 1, 3], 0.4);
      for (const k of ['a2', 'a3', 'a4', 'b2', 'b3', 'b4'] as const) L.off(root, n[k], [k < 'b' ? 1.5 : -1.5, 1, 1], [2, 1, 2], 0.1);
    }
    if (s < 0.8) {
      // teetering, a leg at a time
      const k = s / 0.8;
      n.booth.position.y = 1.28 - 0.5 * k * k + Math.sin(t * 45) * 0.03;
      n.booth.rotation.z = Math.sin(s * 9) * 0.16 * k + 0.12 * k;
      n.booth.rotation.x = Math.sin(s * 7 + 1) * 0.1 * k;
      for (let i = 0; i < LEGS; i++)
        if (s > 0.1 + i * 0.08) {
          const a = ((i + 0.5) / LEGS) * TAU;
          L.off(this.l.object, l[`t${i}`], [Math.sin(a) * 2.5, 2.5, Math.cos(a) * 2.5], [i, 2, 3 - i], 0.12);
          L.off(this.l.object, l[`s${i}`], [Math.sin(a) * 3.5, 3, Math.cos(a) * 3.5], [3 - i, 1, i], 0.12);
        }
    } else {
      const k = clamp((s - 0.8) / 0.35, 0, 1);
      n.booth.position.y = Math.max(0.05, 0.78 * (1 - easeOutBack(k, 0.8)));
      n.booth.rotation.z = 0.1 * (1 - k) - 0.06;
      n.booth.rotation.x = 0.05 * k;
      L.off(root, n.hatch, [0.6, 6, 4.5], [7, 1, 2], 0.08);
      L.off(root, n.sign, [-1.5, 3, 3], [3, 2, 1], 0.1);
      if (s > 1.12) {
        L.off(root, n.bell, [1.2, 6.5, 2.6], [6, 1, 5], 0.35);
        L.off(root, n.holes, [-0.6, 3, -3.4], [-3, 0.5, 0.6], 0.4);
        L.off(root, n.hooksL, [-2, 4, 3], [5, 2, 3], 0.05);
        L.off(root, n.hooksR, [2, 4, 3], [4, 3, 5], 0.05);
        L.off(root, n.lamp, [0.7, 3.6, 3.2], [2.5, 1.4, 2], 0.24);
        n.neck.scale.setScalar(0.001);
      }
      if (s > 1.7) {
        // what's left of the booth sags flat
        const q = clamp((s - 1.7) / 0.3, 0, 1);
        n.booth.scale.set(1 + 0.12 * q, 1 - 0.45 * q * q, 1 + 0.12 * q);
      }
    }
    if (this.loose.has(n.lamp)) {
      const [x, y, z] = world(f, n.lamp.position.x, n.lamp.position.y + 0.3, n.lamp.position.z);
      Object.assign(this.glow, { x, y, z });
    }
    this.glow.on = clamp(2.6 - s, 0, 1) * 0.9;
    this.finish(dt);
  }
}

export const concierge: FoeDef = bossDef(
  { kind: 'concierge', name: 'The Concierge', toughness: 72, bite: 0.2, speed: 2.5, r: 1.55, h: 3.4, mass: 40, cost: 20, overtime: 90, stuff: 'wood' },
  (f, g) => new Concierge(f, g, 'The Concierge'),
  (stage, f) => new Booth(stage, f),
);
