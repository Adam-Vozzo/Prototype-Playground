/**
 * The Long Lift: seven paternoster cars that came off the track together and kept going. It slithers, doors clapping like
 * legs. One car has its light on: that's the one that hurts. The light moves along, cars break off, what's left is quicker.
 *
 * The foe's own circle is wherever the light is. The other cars are stand-ins pushed on to g.foes with infinite mass:
 * they block, they can be hit for a scratch, and they pass that on.
 */
import * as THREE from 'three';
import { clamp, dist, ease, Spring, wrapAngle, yawOf } from '../core/math';
import type { Foe, FoeDef, FoeView, Game, Spot } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { Rig, rigModel } from '../look/rig';
import type { Lamp, Stage } from '../look/stage';
import { BossBody, bossDef, Mind, mindOf, type Act } from './boss-kit';

const CARS = 7;
/** Cars left in each phase. */
const LEFT = [7, 5, 4];
const GAP = 2.05;

interface Car {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Riding over something. */
  up: number;
  on: boolean;
  ouch: number;
}
interface Hole {
  mesh: THREE.Mesh;
  t: number;
  life: number;
}

// ───────────────────────────── the script ─────────────────────────────

class LongLift extends Mind {
  readonly cars: Car[] = [];
  lit = 0;
  count = CARS;
  /** Metres per second, eased, for the view. */
  speed = 0;
  /** Metres travelled. */
  s = 0;
  private head = { x: 0, y: 0, z: 0, yaw: 0 };
  private trail: { x: number; y: number; z: number; s: number }[] = [];
  private stand: Foe[] = [];
  private holes: Hole[] = [];
  private turn = 0;
  private way = 1;
  /** Running into you hurts. */
  private rough = 0;
  /** Where being hit by a passing car counts: what was marked. The rest of the train only shoves. */
  private fair: ((x: number, z: number) => boolean) | null = null;
  private bruise = 0;
  private litHp = 0;
  private litT = 0;
  private jumped = false;
  private grazed = { at: -1, n: 0 };

  constructor(f: Foe, g: Game, who: string) {
    super(f, g, who);
    this.hard = 0.45;
    this.soft = 0.85;
    const yaw = yawOf(this.room.x - f.x, this.room.z - f.z);
    Object.assign(this.head, { x: f.x, y: -4, z: f.z, yaw });
    // coiled up under the floor
    for (let i = 0; i <= 40; i++) this.trail.push({ x: f.x, y: -4 - (40 - i) * 0.5, z: f.z, s: i * 0.5 });
    this.s = 20;
    for (let i = 0; i < CARS; i++) this.cars.push({ x: f.x, y: -9, z: f.z, yaw, pitch: 0, up: 0, on: true, ouch: 0 });
    for (let i = 0; i < CARS; i++) this.stand.push(standIn(this, i));
    g.foes.push(...this.stand);
    this.litHp = f.hp;
    this.place();
  }

  step(dt: number): void {
    const { f } = this;
    this.bruise -= dt;
    this.rough = Math.max(0, this.rough - dt);
    for (const c of this.cars) c.ouch = Math.max(0, c.ouch - dt / 0.2);
    this.litT += dt;
    const deep = this.cars[this.lit].y < -1;
    if (!this.busy && !deep && (this.litHp - f.hp > f.hpMax * 0.07 || this.litT > 11)) this.light((this.lit + (this.lit >= this.count - 1 ? -1 : this.lit <= 0 ? 1 : this.g.rng() < 0.5 ? 1 : -1) + this.count) % this.count);
    const was = { x: this.head.x, y: this.head.y, z: this.head.z };
    super.step(dt);
    if (f.dead) return;
    const v = Math.hypot(this.head.x - was.x, this.head.y - was.y, this.head.z - was.z) / Math.max(dt, 1e-4);
    this.speed = ease(this.speed, Math.min(v, 18), 0.08, dt);
    this.place(dt);
    this.contact();
    this.holes_(dt);
  }
  /** A scratch on an unlit car. */
  graze(i: number, amount: number): number {
    const { f, g } = this;
    if (this.grazed.at !== g.time) this.grazed = { at: g.time, n: 0 };
    // one wide swing across the whole train isn't seven swings
    if (++this.grazed.n > 2) return 0;
    this.cars[i].ouch = 1;
    const n = Math.min(super.guard(amount) * 0.35, f.hp - 1);
    f.hp -= Math.max(0, n);
    return Math.max(0, n);
  }

  protected *intro(): Act {
    const { f, g } = this;
    this.go('arrive');
    this.lit = 0;
    f.mem.lit = 0;
    const m = this.mark(g.fx.circle(this.head.x, this.head.z, 2.4));
    g.bus.emit('tell', { foe: f, kind: 'rumble' });
    let next = 0;
    yield* this.wait(1.5, (dt, k) => {
      m.set(k);
      if ((next -= dt) <= 0) {
        next = 0.22;
        this.burst('dust', this.head.x + g.rng.range(-1.4, 1.4), 0.1, this.head.z + g.rng.range(-1.4, 1.4), { power: 0.3 + 0.4 * k, n: 3 });
        this.thump(0.12 + 0.12 * k, this.head.x, this.head.z);
      }
    });
    this.unmark(m);
    this.say('Car arriving.');
    yield* this.breach(this.head.x, this.head.z, this.head.yaw, 8, 4.2, 0.6);
    yield* this.settle(10);
    this.light(2);
    yield* this.prowl(1.2);
  }

  protected *pick(): Act {
    const n = this.turn++;
    const p = this.phase;
    if (p === 1) {
      if (n % 4 === 0) yield* this.express(1);
      else if (n % 4 === 1) yield* this.rain(4);
      else if (n % 4 === 2) yield* this.coil();
      else yield* this.dive();
    } else if (p === 2) {
      if (n % 5 === 0) yield* this.dive();
      else if (n % 5 === 1) yield* this.express(2);
      else if (n % 5 === 2) yield* this.doors();
      else if (n % 5 === 3) yield* this.coil();
      else yield* this.rain(6);
    } else if (n % 4 === 0) yield* this.express(3);
    else if (n % 4 === 1) {
      yield* this.rain(5, false);
      yield* this.coil();
    } else if (n % 4 === 2) {
      yield* this.dive(false);
      yield* this.dive();
    } else yield* this.doors();
    yield* this.prowl([1.2, 0.9, 0.6][p - 1]);
  }

  protected *change(phase: number): Act {
    const { f, g } = this;
    this.strike('snap', 'snap');
    // finish whatever it was in the middle of: nothing hangs in the air
    if (this.cars.some((c) => c.on && Math.abs(c.y) > 0.3) || this.head.y !== 0) {
      if (this.head.y < -0.5) yield* this.breach(this.room.x, this.room.z, this.toHeroFrom(this.room).yaw + Math.PI, 7, 3.4, 0.55);
      this.head.y = Math.max(0, this.head.y);
      yield* this.settle(9);
    }
    const keep = LEFT[phase - 1];
    this.say(phase === 2 ? 'Cars six and seven are out of service.' : 'Please do not hold the doors.');
    for (let i = this.count - 1; i >= keep; i--) {
      const c = this.cars[i];
      c.on = false;
      this.count = i;
      if (this.lit >= i) this.light(Math.max(0, i - 2));
      f.mem.count = i;
      this.burst('chip', c.x, 1.2, c.z, { power: 1, n: 14 });
      this.burst('spark', c.x, 0.6, c.z, { power: 0.8, n: 10 });
      this.burst('dust', c.x, 0.3, c.z, { power: 0.7, n: 8 });
      g.fx.mark('bolts', c.x, c.z, 1);
      g.after(1.65, () => {
        // and out through the bottom
        this.hole(c.x, c.z, 1.3);
        this.burst('dust', c.x, 0.3, c.z, { power: 0.8, n: 10 });
      });
      g.bus.emit('foeAct', { foe: f, kind: 'break' });
      this.thump(0.6, c.x, c.z);
      this.staff(phase === 2 ? 'sweeper' : 'meter', 1, c.x, c.z, c.yaw + 1.57);
      yield* this.wait(0.35, (dt) => this.drive(dt, 3, this.orbit(), 3));
    }
    yield* this.prowl(0.8);
  }
  cancel(): void {
    super.cancel();
    this.rough = 0;
    this.fair = null;
  }
  drop(): void {
    super.drop();
    this.fill();
  }
  private fill(): void {
    for (const h of this.holes.splice(0)) h.mesh.removeFromParent();
  }

  protected end(): void {
    const { f, g } = this;
    this.say('This lift is out of order. Use the stairs.');
    for (const s of this.stand) {
      s.dead = true;
      s.away = true;
      s.st = 0;
    }
    this.cars.forEach((c, i) => {
      if (!c.on) return;
      const back = this.count - 1 - i;
      g.after(DEATH(back), () => {
        this.burst('chip', c.x, 1.2, c.z, { power: 0.9, n: 12 });
        this.burst('spark', c.x, 2, c.z, { power: 0.7, n: 8 });
        this.burst('dust', c.x, 0.3, c.z, { power: 0.6, n: 6 });
        g.fx.mark('bolts', c.x, c.z, 1);
        g.bus.emit('foeAct', { foe: f, kind: 'break' });
        this.thump(i ? 0.4 : 0.8, c.x, c.z);
      });
    });
    g.after(3, () => this.fill());
  }

  // ─────────────── the chain ───────────────

  private at(s: number): { x: number; y: number; z: number } {
    const t = this.trail;
    let lo = 0;
    let hi = t.length - 1;
    if (s >= t[hi].s) return t[hi];
    if (s <= t[0].s) return t[0];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (t[mid].s <= s) lo = mid;
      else hi = mid;
    }
    const k = (s - t[lo].s) / (t[hi].s - t[lo].s || 1);
    return { x: t[lo].x + (t[hi].x - t[lo].x) * k, y: t[lo].y + (t[hi].y - t[lo].y) * k, z: t[lo].z + (t[hi].z - t[lo].z) * k };
  }
  /** Put the head somewhere and remember the way. */
  private to(x: number, y: number, z: number): void {
    const h = this.head;
    this.s += Math.hypot(x - h.x, y - h.y, z - h.z);
    h.x = x;
    h.y = y;
    h.z = z;
    const t = this.trail;
    if (this.s - t[t.length - 1].s > 0.12) t.push({ x, y, z, s: this.s });
    while (t.length > 3 && t[1].s < this.s - CARS * GAP - 2) t.shift();
  }
  /** Drive the head along the floor. */
  private drive(dt: number, speed: number, yaw: number, rate = 3.4): void {
    const h = this.head;
    // no tighter than the cars can follow
    rate = Math.min(rate, Math.max(1.4, speed / 2.2));
    h.yaw += clamp(wrapAngle(yaw - h.yaw), -rate * dt, rate * dt);
    // walls stop it. Nothing lower does: it goes over
    const q = this.room;
    const p = { x: clamp(h.x + Math.sin(h.yaw) * speed * dt, q.x0 + 1.1, q.x1 - 1.1), z: clamp(h.z + Math.cos(h.yaw) * speed * dt, q.z0 + 1.1, q.z1 - 1.1) };
    this.trample(p.x, p.z, 1.4);
    this.to(p.x, h.y > 0.02 ? Math.max(0, h.y - 9 * dt) : h.y, p.z);
  }
  /** How high it has to ride here. */
  private bump(x: number, z: number): number {
    const q = this.room;
    if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) return 0;
    for (const [i, j] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (!this.open_(x + i, z + j)) return 1.05;
    return 0;
  }
  private place(dt = 0): void {
    const { f, g } = this;
    this.cars.forEach((c, i) => {
      if (!c.on) return;
      const s = this.s - i * GAP;
      const p = this.at(s);
      const a = this.at(s + 0.55);
      const b = this.at(s - 0.55);
      c.x = p.x;
      c.y = p.y;
      c.z = p.z;
      const flat = Math.hypot(a.x - b.x, a.z - b.z);
      if (flat > 0.05) c.yaw = yawOf(a.x - b.x, a.z - b.z);
      const [ua, ub] = c.y > -0.5 && c.y < 1 ? [this.bump(a.x, a.z), this.bump(b.x, b.z)] : [0, 0];
      c.up = ease(c.up, Math.max(ua, ub), 0.09, dt);
      c.pitch = Math.atan2(a.y - b.y + (ua - ub) * 0.6, Math.max(0.02, flat));
    });
    const c = this.cars[this.lit];
    f.x = c.x;
    f.z = c.z;
    f.yaw = c.yaw;
    f.vx = f.vz = f.wx = f.wz = 0;
    // the simulation measures how close the Fitter is before we move, so sit out the step the light jumps in
    f.away = this.jumped || c.y < -1;
    this.jumped = false;
    const h = g.hero;
    this.stand.forEach((q, i) => {
      const o = this.cars[i];
      q.x = o.x;
      q.z = o.z;
      q.yaw = o.yaw;
      q.vx = q.vz = 0;
      // stand-ins only stand in when it matters, so nobody's gun aims at a dark car across the room
      const near = o.on && i !== this.lit && o.y > -1 && o.y < 1.6 && dist(o.x, o.z, h.x, h.z) < 4.6;
      if (near && q.away) (q.x = o.x), (q.z = o.z);
      q.away = !near;
    });
  }
  private light(i: number): void {
    const { f, g } = this;
    this.litHp = f.hp;
    this.litT = 0;
    if (i === this.lit) return;
    this.lit = i;
    f.mem.lit = i;
    this.jumped = true;
    const c = this.cars[i];
    g.bus.emit('foeAct', { foe: f, kind: 'light' });
    if (c.y > -1) this.burst('bolt', c.x, 2.3 + c.y, c.z, { power: 0.4, n: 5 });
  }
  /** Being in the way of it. */
  private contact(): void {
    if (this.rough <= 0 || this.bruise > 0) return;
    const { g } = this;
    if (this.fair && !this.fair(g.hero.x, g.hero.z)) return;
    for (const c of this.cars) {
      if (!c.on || c.y > 1.3 || c.y < -1.2 || !g.heroIn(c.x, c.z, 0.95)) continue;
      const s = Math.sign((g.hero.x - c.x) * Math.cos(c.yaw) - (g.hero.z - c.z) * Math.sin(c.yaw)) || 1;
      if (this.bite(1, g.hero.x - Math.cos(c.yaw) * s - Math.sin(c.yaw) * 0.4, g.hero.z + Math.sin(c.yaw) * s - Math.cos(c.yaw) * 0.4, { push: 11 })) this.bruise = 0.9;
      return;
    }
  }
  private hole(x: number, z: number, life: number): void {
    const { g } = this;
    const mesh = new THREE.Mesh(pit(), g.stage.matLoose);
    mesh.position.set(x, g.land.heightAt(x, z) + 0.03, z);
    mesh.rotation.y = g.rng() * 6;
    mesh.scale.setScalar(0.01);
    g.stage.scene.add(mesh);
    this.holes.push({ mesh, t: 0, life });
  }
  private holes_(dt: number): void {
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const h = this.holes[i];
      h.t += dt;
      const k = Math.min(1, h.t / 0.1) * clamp((h.life - h.t) / 0.3, 0, 1);
      h.mesh.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
      if (h.t < h.life) continue;
      h.mesh.removeFromParent();
      this.holes.splice(i, 1);
    }
  }

  // ─────────────── movement ───────────────

  private toHeroFrom(p: Spot): { d: number; yaw: number } {
    const h = this.g.hero;
    return { d: dist(h.x, h.z, p.x, p.z), yaw: yawOf(h.x - p.x, h.z - p.z) };
  }
  /** Round and round the room, weaving. */
  private orbit(): number {
    const { head: h, room: q } = this;
    const rx = Math.max(3, (q.x1 - q.x0) / 2 - 3);
    const rz = Math.max(3, (q.z1 - q.z0) / 2 - 3);
    const mx = (q.x0 + q.x1) / 2;
    const mz = (q.z0 + q.z1) / 2;
    const a = Math.atan2((h.x - mx) / rx, (h.z - mz) / rz) + 0.6 * this.way;
    return yawOf(mx + Math.sin(a) * rx - h.x, mz + Math.cos(a) * rz - h.z) + Math.sin(this.s * 0.75) * 0.5;
  }
  private *prowl(seconds: number): Act {
    this.go('prowl');
    if (this.g.rng() < 0.3) this.way = -this.way;
    const v = [4.4, 5.2, 6.2][this.phase - 1];
    yield* this.wait(seconds, (dt) => this.drive(dt, v, this.orbit(), 3));
  }
  private *travel(x: number, z: number, speed: number, near: number, most: number): Act {
    this.go('prowl');
    for (let t = 0; t < most && dist(this.head.x, this.head.z, x, z) > near; ) {
      const dt = yield;
      t += dt;
      this.drive(dt, speed, yawOf(x - this.head.x, z - this.head.z), 5);
    }
  }
  /** Keep going until every car is back on the floor, then roll to a stop. */
  private *settle(speed: number): Act {
    for (let t = 0; t < 3.2; ) {
      const dt = yield;
      t += dt;
      const up = this.cars.some((c) => c.on && Math.abs(c.y) > 0.05);
      if (!up) break;
      this.drive(dt, speed, this.orbit(), 4.5);
    }
    yield* this.wait(0.25, (dt, k) => this.drive(dt, speed * (1 - k), this.orbit(), 3));
  }
  /** Stopped, doors hanging, light on in the car nearest you. */
  private *halt(state: string, seconds: number): Act {
    const { hero } = this.g;
    let best = this.lit;
    let bd = dist(this.cars[best].x, this.cars[best].z, hero.x, hero.z) - 1.5;
    for (let i = 0; i < this.count; i++) {
      const d = dist(this.cars[i].x, this.cars[i].z, hero.x, hero.z);
      if (d < bd) (bd = d), (best = i);
    }
    this.light(best);
    yield* this.rest(state, seconds);
  }

  // ─────────────── attacks ───────────────

  /** Straight across the room, all of it. */
  private *express(times: number): Act {
    const { f, g, head, room: q } = this;
    const h = g.hero;
    if (times === 1) this.say('Express service. No stops.', false);
    for (let i = 0; i < times; i++) {
      const wide = q.x1 - q.x0 >= q.z1 - q.z0;
      const along = i % 2 === 0 ? wide : !wide;
      const low = along ? head.x < q.x : head.z < q.z;
      const p = along ? this.inside(low ? q.x0 : q.x1, h.z, 1.7) : this.inside(h.x, low ? q.z0 : q.z1, 1.7);
      yield* this.travel(p.x, p.z, [9, 10, 12][this.phase - 1], 1.1, 2.4);
      // whichever side it actually got to
      const flat = along ? (head.x < q.x ? Math.PI / 2 : -Math.PI / 2) : head.z < q.z ? 0 : Math.PI;
      const aim = () => flat + clamp(wrapAngle(this.toHeroFrom(head).yaw - flat), -0.5, 0.5);
      let yaw = aim();
      const far = (a: number) => this.reach(head.x, head.z, a);
      let m = this.mark(g.fx.lane(head.x, head.z, yaw, far(yaw), 2.7));
      let locked = false;
      yield* this.wind('expressUp', 'express', i ? 0.8 : 1.15, [], (k, dt) => {
        if (k < 0.5) yaw = aim();
        else if (!locked) {
          locked = true;
          this.unmark(m);
          m = this.mark(g.fx.lane(head.x, head.z, yaw, far(yaw), 2.7));
        }
        head.yaw += clamp(wrapAngle(yaw - head.yaw), -5 * dt, 5 * dt);
        m.move(head.x, head.z, yaw);
        m.set(k);
      });
      this.unmark(m);
      this.strike('express', 'express');
      head.yaw = yaw;
      const run = far(yaw) - 1.7;
      const [ax, az, sx, sz] = [head.x, head.z, Math.sin(yaw), Math.cos(yaw)];
      this.fair = (x, z) => (x - ax) * sx + (z - az) * sz > 0 && Math.abs((x - ax) * sz - (z - az) * sx) < 1.35 + g.hero.r;
      let v = 6;
      let next = 0;
      for (let d = 0, t = 0; d < run && t < 3; ) {
        const dt = yield;
        t += dt;
        v = Math.min(16, v + 60 * dt);
        this.rough = 0.12;
        this.drive(dt, v, yaw, 0);
        d += v * dt;
        if ((next -= dt) <= 0) {
          next = 0.05;
          this.burst('spark', head.x + g.rng.range(-0.7, 0.7), 0.15, head.z + g.rng.range(-0.7, 0.7), { power: 0.4, n: 2, dx: -Math.sin(yaw), dz: -Math.cos(yaw) });
        }
      }
      // round the end wall, so the tail clears the track
      this.fair = null;
      this.rough = 0;
      this.thump(0.4, head.x, head.z);
      this.way = Math.sign(wrapAngle(yawOf(q.x - head.x, q.z - head.z) - yaw)) || 1;
      // off the marked track it only shoves
      yield* this.wait(0.5, (dt, k) => this.drive(dt, v * (1 - k * 0.6), yaw + this.way * 1.7, 5));
    }
    f.wx = 0;
    yield* this.halt('brake', this.phase === 3 ? 2.6 : 2.8);
  }

  /** Round you, then in. There's always a gap: it isn't as long as it was. */
  private *coil(): Act {
    const { g, head } = this;
    const h = g.hero;
    const R = [3.3, 2.8, 2.5][this.phase - 1];
    const c = this.inside(h.x, h.z, R + 1.3);
    this.say('Stand clear of the doors.', false);
    const m = this.mark(g.fx.circle(c.x, c.z, R + 0.2));
    const dir = Math.sign(wrapAngle(yawOf(c.x - head.x, c.z - head.z) - head.yaw)) || 1;
    const v = [10, 10.5, 11][this.phase - 1];
    yield* this.wind('coilUp', 'coil', this.phase === 1 ? 2.4 : 2.1, [m], (_k, dt) => {
      const d = dist(head.x, head.z, c.x, c.z);
      const a = yawOf(head.x - c.x, head.z - c.z);
      const goal = d > R + 2 ? yawOf(c.x + Math.sin(a - dir * 0.9) * R - head.x, c.z + Math.cos(a - dir * 0.9) * R - head.z) : a - dir * (Math.PI / 2 + clamp((d - R) * 0.6, -0.8, 0.8));
      this.drive(dt, v, goal, 6);
    });
    this.strike('coil', 'crush');
    if (g.heroIn(c.x, c.z, R - 0.1)) this.bite(1.2, c.x, c.z, { push: 3 });
    g.fx.ring(c.x, c.z, R, 0xffe8d0, 0.3);
    for (const q of this.cars) if (q.on && q.y > -1) this.burst('dust', q.x, 0.2, q.z, { power: 0.4, n: 3 });
    this.thump(0.6, c.x, c.z);
    yield* this.wait(0.3);
    yield* this.halt('tangled', 2.7);
  }

  /** Down through the floor, under it, and up along the line. */
  private *dive(rest = true): Act {
    const { f, g, head } = this;
    const h = g.hero;
    // aim for somewhere with floor left in front of it
    const yaw0 = head.yaw + clamp(wrapAngle(yawOf(this.room.x - head.x, this.room.z - head.z) - head.yaw), -1.2, 1.2);
    const a = this.inside(head.x + Math.sin(yaw0) * 3, head.z + Math.cos(yaw0) * 3, 1.8);
    const m = this.mark(g.fx.circle(a.x, a.z, 1.9));
    yield* this.wind('diveUp', 'dive', 0.8, [m], (_k, dt) => (head.yaw += clamp(wrapAngle(yawOf(a.x - head.x, a.z - head.z) - head.yaw), -4 * dt, 4 * dt)));
    this.say('Going down.', false);
    this.strike('dive', 'dive');
    const x0 = head.x;
    const z0 = head.z;
    let burst = false;
    this.rough = 0.2;
    this.fair = (x, z) => dist(x, z, a.x, a.z) < 1.9 + g.hero.r;
    yield* this.wait(0.42, (_dt, k) => {
      this.to(x0 + (a.x - x0) * Math.min(1, k * 1.15), 2.1 * Math.sin(Math.min(1, k * 1.4) * Math.PI) * (k < 0.72 ? 1 : 0) - (k > 0.7 ? (k - 0.7) * 15 : 0), z0 + (a.z - z0) * Math.min(1, k * 1.15));
      if (k > 0.66 && !burst) {
        burst = true;
        this.hole(a.x, a.z, 2.1);
        this.burst('chip', a.x, 0.3, a.z, { power: 1, n: 16 });
        this.burst('dust', a.x, 0.3, a.z, { power: 1, n: 12 });
        if (g.heroIn(a.x, a.z, 1.7)) this.bite(0.9, a.x, a.z);
        this.thump(0.5, a.x, a.z);
      }
    });
    this.fair = null;
    this.rough = 0;
    // the line: through where you'll be, the longest way there is
    const p = this.inside(h.x + h.vx * 0.35, h.z + h.vz * 0.35, 2.2);
    let yaw = 0;
    let long = 0;
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * Math.PI * 2;
      const l = Math.min(10.5, this.reach(p.x, p.z, q)) + g.rng() * 1.5;
      if (l > long) (long = l), (yaw = q);
    }
    long = clamp(this.reach(p.x, p.z, yaw) - 1.8, 3.5, 8.5);
    const e = { x: p.x - Math.sin(yaw) * 0.4, z: p.z - Math.cos(yaw) * 0.4 };
    const up = this.mark(g.fx.circle(p.x, p.z, 2.2));
    const lane = this.mark(g.fx.lane(p.x, p.z, yaw, long + 1.5, 2.6));
    const from = { ...head };
    let next = 0;
    yield* this.wind('under', 'rumble', this.phase === 3 ? 1.15 : 1.3, [up, lane], (k, dt) => {
      const t = Math.min(1, k * 1.1);
      this.to(from.x + (e.x - from.x) * t, from.y + (-4.5 - from.y) * Math.min(1, k * 3) + (k > 0.8 ? (k - 0.8) * 6 : 0), from.z + (e.z - from.z) * t);
      if ((next -= dt) <= 0) {
        next = 0.16;
        this.burst('dust', p.x + g.rng.range(-1.6, 1.6), 0.1, p.z + g.rng.range(-1.6, 1.6), { power: 0.25 + 0.4 * k, n: 2 });
        this.thump(0.12, p.x, p.z);
      }
    });
    this.say('Going up.', false);
    if (g.heroIn(p.x, p.z, 2)) this.bite(1.15, p.x, p.z, { push: 10 });
    yield* this.breach(e.x, e.z, yaw, long, 4.4, 0.72);
    f.tell = 0;
    yield* this.settle(rest ? 12 : 13);
    if (rest) yield* this.halt('landed', 2.7);
    else yield* this.prowl(0.35);
  }
  private *breach(x: number, z: number, yaw: number, long: number, high: number, seconds: number): Act {
    const { g, head } = this;
    this.strike('breach', 'breach');
    this.hole(x, z, 1.7);
    this.burst('chip', x, 0.4, z, { power: 1, n: 20 });
    this.burst('dust', x, 0.4, z, { power: 1, n: 16 });
    this.thump(0.75, x, z);
    this.trample(x, z, 2);
    head.yaw = yaw;
    const y0 = head.y;
    yield* this.wait(seconds, (_dt, k) => {
      this.rough = 0.12;
      const y = y0 * Math.max(0, 1 - k / 0.16) + high * Math.sin(Math.PI * Math.pow(k, 0.85));
      this.to(x + Math.sin(yaw) * long * k, k >= 1 ? 0 : y, z + Math.cos(yaw) * long * k);
    });
    const lx = head.x;
    const lz = head.z;
    head.y = 0;
    if (!this.busy && g.heroIn(lx, lz, 1.9)) this.bite(1, lx, lz, { push: 10 });
    this.trample(lx, lz, 1.8);
    this.burst('dust', lx, 0.3, lz, { power: 1, n: 14 });
    this.burst('chip', lx, 0.3, lz, { power: 0.7, n: 8 });
    g.fx.mark('scratch', lx, lz, 0.9);
    g.bus.emit('foeAct', { foe: this.f, kind: 'slam' });
    this.thump(0.7, lx, lz);
  }

  /** There are more cars up there. There were. */
  private *rain(n: number, rest = true): Act {
    const { f, g } = this;
    const h = g.hero;
    yield* this.wind('callUp', 'drop', 0.75, [], (_k, dt) => this.drive(dt, 1.5, this.orbit(), 2));
    this.strike('drop', 'drop');
    const v = [4.4, 5, 5.5][this.phase - 1];
    for (let i = 0; i < n; i++) {
      const lead = i % 2 ? 0.9 : 0;
      const a = g.rng.range(0, 6.28);
      const off = i % 3 === 2 ? g.rng.range(2, 3.6) : g.rng.range(0, 0.8);
      const p = this.inside(h.x + h.vx * lead + Math.sin(a) * off, h.z + h.vz * lead + Math.cos(a) * off, 1.4);
      this.fall({
        x: p.x, z: p.z, r: 1.75, time: 1.3, bite: 1, spin: 0.35, geometry: wreck(), push: 9,
        then: (x, z) => {
          this.burst('chip', x, 0.7, z, { power: 1, n: 14 });
          this.burst('dust', x, 0.2, z, { power: 0.7, n: 8 });
          g.bus.emit('foeAct', { foe: f, kind: 'crash' });
          this.thump(0.45, x, z);
        },
      });
      g.bus.emit('foeAct', { foe: f, kind: 'toss' });
      yield* this.wait(this.phase === 1 ? 0.5 : 0.38, (dt) => this.drive(dt, v, this.orbit(), 3));
    }
    if (!rest) return;
    yield* this.wait(0.7, (dt, k) => this.drive(dt, v * (1 - k), this.orbit(), 3));
    yield* this.halt('brake', 2.3);
  }

  /** Doors open. Somebody was in there. */
  private *doors(): Act {
    yield* this.wind('doorsUp', 'doors', 0.8, [], (k, dt) => this.drive(dt, 3 * (1 - k), this.orbit(), 2));
    this.open = 2.4;
    this.strike('doors', 'staff');
    for (let i = 1; i < this.count; i += 2) {
      const c = this.cars[i];
      const side = this.toHeroFrom(c).yaw;
      this.staff(i === 1 ? 'meter' : 'sweeper', i === 1 ? 2 : 1, c.x, c.z, side);
      yield* this.wait(0.2);
    }
    yield* this.wait(2);
    this.open = 0;
  }
}

/** Seconds after death that each car lets go, tail first. */
const DEATH = (back: number): number => 0.4 + back * 0.24;

// ───────────────────────────── stand-ins ─────────────────────────────

const none = new THREE.Object3D();
const CAR: FoeDef = {
  kind: 'longlift', name: 'Car', role: 'tank', toughness: 1, bite: 0, speed: 0, r: 1.05, h: 2.4, mass: Infinity, cost: 0, overtime: 0, stuff: 'wood',
  view: () => blank(() => {}),
  think: () => {},
};
function blank(flash: (v: number) => void): FoeView {
  return { object: none, pose() {}, flash, tint() {}, gone() {}, dispose() {} };
}
function standIn(m: LongLift, i: number): Foe {
  const def: FoeDef = { ...CAR, guard: (f, _g, amount) => ((f.hp = f.hpMax), m.graze(i, amount)) };
  return {
    x: m.f.x, z: m.f.z, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, r: def.r, h: def.h, yaw: 0, hp: m.f.hpMax * 0.98, hpMax: m.f.hpMax * 0.98, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 },
    id: -100 - i, kind: 'longlift', def, view: blank(() => {}), bite: 0, wx: 0, wz: 0, state: 'car', st: 0, age: 0, tell: 0, awake: true, quirks: [], promoted: false, hyped: 0, enc: null, mem: {}, ouch: 0, away: true,
  };
}

// ───────────────────────────── the body ─────────────────────────────

const RED = 0x74303a;
const RED_LIT = 0xa04a50;
const CREAM = 0xddd2b6;
const BRASS = 0xd9ac4e;
const DARK = 0x1a1418;
const WARM = 0xffc070;
/** The floor dial it has for a face, tipped back to be read from above. */
const FACE: V3 = [0, 1.92, 1.06];
const TILT = 0.72;

function carShape(s: Shape, i: number): Shape {
  s.box(1.72, 0.26, 1.72, { at: [0, 0.32, 0], color: 0xf2c23c, top: 0xffd257, tile: 'hazard' })
    .box(1.56, 1.75, 0.12, { at: [0, 1.32, 0.78], color: RED, top: RED_LIT, tile: 'plank' })
    .box(1.56, 1.75, 0.12, { at: [0, 1.32, -0.78], color: RED, top: RED_LIT, tile: 'plank' })
    .box(1.2, 1.68, 1.4, { at: [0, 1.3, 0], color: DARK, tile: 'void' })
    .box(1.8, 0.16, 1.8, { at: [0, 2.24, 0], color: 0x3a2a30, top: 0x5a434a, tile: 'enamel' })
    .box(1.62, 0.1, 1.62, { at: [0, 2.36, 0], color: 0xb0a48a, top: CREAM, tile: 'enamel', taper: 0.88 })
    .box(0.24, 0.16, 0.8, { at: [0, 0.34, 1.15], color: 0x4a4650, tile: 'steel' });
  // a guide wheel on alternate corners of the roof
  if (i) s.cyl(0.34, 0.34, 0.16, { at: [i % 2 ? 0.45 : -0.45, 2.55, 0], rot: [0, 0, Math.PI / 2], color: 0x6a6570, top: 0x9a949c, tile: 'steel', sides: 7 });
  return s;
}
function build() {
  type Part = Parameters<typeof rigModel>[0][string];
  const parts: Record<string, Part> = {};
  for (let i = 0; i < CARS; i++) {
    const s = carShape(new Shape(), i);
    if (!i) {
      // the front car: a floor dial for a face, two lamps, a red beacon
      const dial = new Shape()
        .cyl(0.84, 0.9, 0.24, { rot: [Math.PI / 2, 0, 0], color: 0x9a7428, top: BRASS, tile: 'chrome', sides: 10 })
        .geo(new THREE.CircleGeometry(0.72, 10), { at: [0, 0, 0.125], color: 0xfff0cc, tile: 'plain', glow: 0.65 });
      for (let k = 0; k < 7; k++) {
        const a = -1.5 + k * 0.5;
        dial.geo(new THREE.PlaneGeometry(0.09, 0.2), { at: [Math.sin(a) * 0.56, Math.cos(a) * 0.56, 0.135], rot: [0, 0, -a], color: k > 4 ? 0xc03a24 : 0x2a2024, tile: 'plain' });
      }
      s.add(dial, { at: FACE, rot: [-TILT, 0, 0] });
      for (const x of [-0.6, 0.6]) s.cyl(0.24, 0.17, 0.26, { at: [x, 0.56, 0.98], rot: [Math.PI / 2, 0, 0], color: 0x4a4650, tile: 'steel', sides: 6 }).geo(new THREE.CircleGeometry(0.2, 6), { at: [x, 0.56, 1.12], color: 0xfff2d0, tile: 'plain', glow: 1 });
      s.cyl(0.22, 0.26, 0.12, { at: [0, 2.46, -0.2], color: 0x3a2a30, tile: 'steel', sides: 6 }).ball(0.2, { at: [0, 2.62, -0.2], color: 0xff4a38, tile: 'plain', glow: 1, seg: 5 });
    }
    parts[`c${i}`] = { shape: s };
  }
  // half-height gates: whatever is in there can see out, and you can see which one is lit
  const gate = new Shape()
    .box(0.09, 1.2, 1.42, { at: [0, -0.1, -0.71], color: 0xa89a7c, top: CREAM, tile: 'enamel' })
    .box(0.12, 0.12, 1.46, { at: [0, 0.52, -0.71], color: BRASS, tile: 'chrome' });
  for (let i = 0; i < CARS; i++) {
    parts[`l${i}`] = { parent: `c${i}`, at: [0.82, 1.1, 0.71], shape: gate };
    parts[`r${i}`] = { parent: `c${i}`, at: [-0.82, 1.1, 0.71], shape: gate };
  }
  parts.glow = {
    shape: new Shape()
      .box(1.36, 1.6, 1.42, { at: [0, 1.32, 0], color: WARM, top: 0xffe6a8, tile: 'plain', glow: 1 })
      .box(1.0, 0.12, 1.0, { at: [0, 2.44, 0], color: 0xffe2a0, tile: 'windowlit', glow: 1, uv: 0 })
      .box(1.86, 0.1, 1.86, { at: [0, 2.14, 0], color: WARM, tile: 'plain', glow: 1 }),
  };
  parts.hand = { parent: 'c0', at: [0, FACE[1] + 0.16 * Math.sin(TILT), FACE[2] + 0.16 * Math.cos(TILT)], rot: [-TILT, 0, 0], shape: new Shape().box(0.13, 0.7, 0.04, { at: [0, 0.22, 0], color: 0xc03a24, tile: 'plain', taper: 0.3 }).cyl(0.13, 0.13, 0.07, { rot: [Math.PI / 2, 0, 0], color: 0x2a2024, tile: 'plain', sides: 6 }) };
  // two lengths of guide rail it took with it
  const jaw = new Shape()
    .box(0.17, 0.2, 1.15, { at: [0.12, 0, 0.55], rot: [0, 0.22, 0], color: 0x7a7480, top: 0xb6b0b8, tile: 'steel' })
    .box(0.17, 0.2, 0.75, { at: [0.02, 0, 1.3], rot: [0, -0.75, 0], color: 0x7a7480, top: 0xb6b0b8, tile: 'steel' })
    .box(0.2, 0.24, 0.24, { at: [-0.22, 0, 1.55], rot: [0, -0.75, 0], color: 0xf2c23c, tile: 'hazard' });
  parts.jawL = { parent: 'c0', at: [0.78, 0.5, 0.85], shape: jaw };
  parts.jawR = { parent: 'c0', at: [-0.78, 0.5, 0.85], shape: jaw.mirrored() };
  parts.tail = { shape: new Shape().tube([[0, 0, 0], [0.1, -0.1, -0.7], [-0.12, -0.25, -1.4], [0.05, -0.3, -2.1]], (t) => 0.09 - t * 0.03, { color: 0x8c8078, tile: 'cable', sides: 4, steps: 4 }).box(0.5, 0.4, 0.5, { at: [0.05, -0.25, -2.3], color: 0x4a4650, top: 0x7a7480, tile: 'steel' }) };
  return rigModel(parts);
}
let model: ReturnType<typeof build> | null = null;
let wreckGeo: THREE.BufferGeometry | null = null;
const wreck = () => (wreckGeo ??= carShape(new Shape(), 1).build());
let pitGeo: THREE.BufferGeometry | null = null;
const pit = () => {
  if (pitGeo) return pitGeo;
  const s = new Shape().cyl(1.62, 1.62, 0.02, { color: 0x0c080a, tile: 'plain', sides: 11 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    s.box(0.95, 0.09, 0.55, { at: [Math.sin(a) * 1.75, 0.16, Math.cos(a) * 1.75], rot: [-0.5 * Math.cos(a), a, 0.5 * Math.sin(a)], color: 0x6a6068, top: 0x8a8088, tile: 'concrete', vary: 0.12 });
  }
  return (pitGeo = s.build());
};

class Train extends BossBody {
  private r;
  private roll: Spring[] = [];
  private nod: Spring[] = [];
  private flap: Spring[] = [];
  private rear = new Spring(0, 110, 11);
  private jaw = new Spring(0.2, 160, 9);
  private dial = new Spring(0, 70, 5);
  private squeeze = new Spring(0, 260, 12);
  private was: number[] = [];
  private gone_: number[] = [];
  private glow: Lamp;
  private at: Car[];
  private punch = 0;

  constructor(stage: Stage, f: Foe) {
    super(stage, f);
    this.r = this.own(new Rig((model ??= build()), stage));
    this.glow = this.lamp(7.5, 0xffb060);
    for (let i = 0; i < CARS; i++) {
      this.roll.push(new Spring(0, 70, 6));
      this.nod.push(new Spring(0, 90, 7));
      this.flap.push(new Spring(0.2, 130, 7));
      this.was.push(0);
      this.gone_.push(0);
    }
    // for the lineup: a loose S
    this.at = Array.from({ length: CARS }, (_, i) => {
      const p = (k: number): V3 => [Math.sin(k * 0.78 + 0.25) * 2.6, 0, 3 - k * 1.42];
      const a = p(i - 0.2);
      const b = p(i + 0.2);
      const c = p(i);
      return { x: c[0], y: 0, z: c[2], yaw: yawOf(a[0] - b[0], a[2] - b[2]), pitch: 0, up: 0, on: true, ouch: 0 };
    });
  }

  pose(f: Foe, dt: number, t: number): void {
    // the cars are placed in the world, not around the lit one
    this.object.position.set(0, 0, 0);
    this.object.rotation.set(0, 0, 0);
    const m = mindOf<LongLift>(f);
    const cars = m?.cars ?? this.at;
    const N = this.r.node;
    const floor = f.enc && m ? m.g.land.heightAt(m.room.x, m.room.z) : 0;
    if (f.dead) return this.die(f, cars, floor, dt, t);
    this.r.reset();
    const s = f.state;
    const tell = f.tell;
    const lit = f.mem.lit ?? 2;
    const count = f.mem.count ?? CARS;
    const run = m?.s ?? t * 4;
    const v = clamp((m?.speed ?? 0) / 6, 0, 1.6);
    const rest = s === 'brake' || s === 'tangled' || s === 'landed';

    // head up to threaten, down to charge
    let rear = 0;
    let jaw = 0.25 + 0.1 * Math.sin(t * 3);
    if (s === 'expressUp') (rear = 0.75 * tell), (jaw = 0.25 + 0.7 * tell);
    else if (s === 'express') jaw = 0.05;
    else if (s === 'diveUp') (rear = 1.25 * tell), (jaw = 0.7 * tell);
    else if (s === 'callUp') (rear = 0.9 * tell), (jaw = 0.5);
    else if (s === 'coilUp') jaw = 0.8;
    else if (s === 'coil') jaw = 0;
    else if (s === 'snap') (rear = 0.8), (jaw = 1);
    else if (rest) (rear = -0.1), (jaw = 0.75 + 0.1 * Math.sin(t * 5));
    const up = this.rear.step(rear, dt);
    const sq = this.squeeze.step(s === 'coil' ? 1 : 0, dt);
    for (let i = 0; i < CARS; i++) {
      const c = cars[i];
      const n = N[`c${i}`];
      if (!c.on) {
        this.wreck(i, c, floor, dt);
        continue;
      }
      const turn = wrapAngle(c.yaw - this.was[i]) / Math.max(dt, 0.008);
      if (dt > 0) this.was[i] = c.yaw;
      const wave = Math.sin(run * 1.6 - i * 1.15);
      const roll = this.roll[i].step(clamp(-turn * 0.05, -0.28, 0.28) + wave * 0.055 * v + (rest ? 0.05 * Math.sin(i * 2.1) : 0), dt);
      const nod = this.nod[i].step(clamp(c.pitch, -1.35, 1.35), dt);
      const front = Math.max(0, 1 - i * 0.55);
      const bob = Math.abs(Math.sin(run * 1.9 + i * 0.9)) * 0.09 * Math.min(1, v);
      const k = c.y < -2.7 ? 0.001 : 1;
      // pulled toward the middle when it squeezes
      const side = sq * 0.45;
      n.position.set(c.x + Math.cos(c.yaw) * side * (m ? this.inward(cars, count, i) : 0), floor + c.y + c.up + bob + front * up, c.z - Math.sin(c.yaw) * side * (m ? this.inward(cars, count, i) : 0));
      n.rotation.set(-nod - front * up * 0.42 + c.ouch * 0.05, c.yaw + (rest && !i ? Math.sin(t * 2.3) * 0.18 : 0), roll, 'YXZ');
      n.scale.setScalar(k * (1 + 0.06 * c.ouch));
      // gates: shut in a row before a run, flapping like legs on the move, hanging when it stops
      let g = 0.32 + 0.3 * Math.sin(run * 2.1 - i * 1.2) * Math.min(1, v + 0.3);
      if (s === 'expressUp' || s === 'coilUp') g = tell * count > i ? 0 : 0.7;
      else if (s === 'express' || s === 'coil') g = 0.03;
      else if (s === 'doorsUp') g = 0.05 + 0.08 * Math.sin(t * 50 + i) * tell;
      else if (s === 'doors') g = 1.9;
      else if (rest) g = i === lit ? 1.7 : 0.9 + 0.08 * Math.sin(t * 3 + i);
      else if (s === 'breach' || s === 'dive') g = 0.6 + 0.5 * Math.sin(t * 19 + i * 1.3);
      const a = clamp(this.flap[i].step(g, dt), -0.03, 2.2);
      N[`l${i}`].rotation.y = -a;
      N[`r${i}`].rotation.y = a * (0.86 + 0.1 * Math.sin(i));
    }
    const j = this.jaw.step(jaw, dt);
    N.jawL.rotation.set(0, j * 0.8, 0);
    N.jawR.rotation.set(0, -j * 0.8, 0);
    const d = this.dial.step(s.endsWith('Up') || s === 'under' ? 1.5 - tell * 3 : rest ? Math.sin(t * 4) * 0.4 + 1.5 : 1.5 * Math.sin(run * 0.12), dt);
    N.hand.rotation.order = 'XYZ';
    N.hand.rotation.z = clamp(d, -1.7, 1.7);
    // the lit car
    const L = cars[lit];
    const n = N[`c${lit}`];
    N.glow.position.copy(n.position);
    N.glow.quaternion.copy(n.quaternion);
    this.punch = Math.max(0, this.punch - dt / 0.14);
    n.scale.multiplyScalar(1 + 0.07 * this.punch);
    N.glow.scale.copy(n.scale).multiplyScalar(1 + 0.05 * this.punch);
    const e = cars[count - 1];
    const w = N[`c${count - 1}`];
    N.tail.position.set(w.position.x - Math.sin(e.yaw) * 0.85, w.position.y + 0.42, w.position.z - Math.cos(e.yaw) * 0.85);
    N.tail.rotation.set(-this.nod[count - 1].x * 0.8, e.yaw - this.roll[count - 1].v * 0.25 + Math.sin(run * 1.3) * 0.25 * Math.min(1, v), 0, 'YXZ');
    N.tail.scale.copy(w.scale);
    Object.assign(this.glow, { x: L.x, y: floor + L.y + 2.7, z: L.z });
    const on = L.y < -1 ? 0 : (rest || s === 'doors' ? 1.35 : 0.95) * (0.93 + 0.07 * Math.sin(t * 11));
    this.glow.on += (on - this.glow.on) * Math.min(1, dt / 0.08);
    this.shade(m, cars);
    this.finish(dt);
  }
  /** A white flash the size of a train is too much. Only the car that was hit answers. */
  flash(v: number): void {
    super.flash(v * 0.25);
    this.punch = Math.max(this.punch, v);
  }
  /** Which side of car i the inside of the curve is. */
  private inward(cars: Car[], count: number, i: number): number {
    const a = cars[Math.max(0, i - 1)];
    const b = cars[Math.min(count - 1, i + 1)];
    return Math.sign(wrapAngle(a.yaw - b.yaw));
  }
  /** Every car gets a blob under it; the simulation only knows about one. */
  private shade(m: LongLift | undefined, cars: Car[]): void {
    if (!m) return;
    cars.forEach((c, i) => c.on && i !== m.lit && c.y > -1 && m.g.fx.shadow(c.x, m.g.land.heightAt(c.x, c.z), c.z, 1.25));
  }
  /** Over on its side, hinged on the bottom edge. `t` seconds in. */
  private topple(i: number, c: Car, floor: number, t: number, slide: number): void {
    const n = this.r.node[`c${i}`];
    const side = i % 2 ? 1 : -1;
    const k = Math.min(1, t / 0.5);
    const after = t - 0.5;
    const a = (Math.PI / 2) * k * k - (after > 0 ? Math.abs(Math.sin(after * 9)) * 0.16 * Math.exp(-after * 5) : 0);
    const x = side * (0.86 * (1 - Math.cos(a)) + slide * (1 - Math.exp(-t * 3)));
    n.position.set(c.x + Math.cos(c.yaw) * x, floor + 0.86 * Math.sin(a), c.z - Math.sin(c.yaw) * x);
    n.rotation.set(0, c.yaw + side * 0.25 * k, -side * a, 'YXZ');
    this.r.node[`l${i}`].rotation.y = -1.9 * k;
    this.r.node[`r${i}`].rotation.y = 1.5 * k;
  }
  /** Broken off: over it goes, then through the floor. */
  private wreck(i: number, c: Car, floor: number, dt: number): void {
    const t = (this.gone_[i] += dt);
    const n = this.r.node[`c${i}`];
    this.topple(i, c, floor, t, 0);
    const d = t - 1.7;
    if (d > 0) n.position.y -= 11 * d * d;
    n.scale.setScalar(d > 0.6 ? 0.001 : 1);
  }

  /** The light runs the length of it, putting cars out as it goes; the front one is last to hear. */
  private die(f: Foe, cars: Car[], floor: number, dt: number, t: number): void {
    const N = this.r.node;
    const count = f.mem.count ?? CARS;
    const s = f.st;
    let last = 0;
    for (let i = CARS - 1; i >= 0; i--) {
      const c = cars[i];
      if (!c.on) {
        this.wreck(i, c, floor, dt);
        continue;
      }
      const at = DEATH(count - 1 - i);
      const n = N[`c${i}`];
      if (s < at) {
        last = i;
        n.position.y = floor + Math.max(0, c.y) + Math.abs(Math.sin(t * 31 + i)) * 0.07 + (i ? 0 : 1.1 * clamp(s / at, 0, 1));
        n.rotation.z = Math.sin(t * 27 + i * 2) * 0.05;
        if (!i) n.rotation.x = -0.5 * clamp(s / at, 0, 1);
        continue;
      }
      this.topple(i, c, floor, s - at, 0.5);
    }
    N.tail.scale.setScalar(s > DEATH(0) ? 0.001 : 1);
    const n = N[`c${last}`];
    const alive = s < DEATH(count - 1);
    N.glow.position.copy(n.position);
    N.glow.quaternion.copy(n.quaternion);
    N.glow.scale.setScalar(alive ? 1 : 0.001);
    N.hand.rotation.z = Math.sin(s * 9) * 1.6;
    N.jawL.rotation.y = 0.9 + Math.sin(t * 20) * 0.1;
    N.jawR.rotation.y = -0.9 - Math.sin(t * 23) * 0.1;
    Object.assign(this.glow, { x: cars[last].x, y: floor + 2.7, z: cars[last].z });
    this.glow.on = alive ? 1.2 : Math.max(0, this.glow.on - dt * 2);
    this.finish(dt);
  }
}

export const longlift: FoeDef = bossDef(
  { kind: 'longlift', name: 'The Long Lift', toughness: 90, bite: 0.22, speed: 5, r: 1.2, h: 2.6, mass: Infinity, cost: 20, overtime: 180, stuff: 'wood' },
  (f, g) => new LongLift(f, g, 'The Long Lift'),
  (stage, f) => new Train(stage, f),
);
