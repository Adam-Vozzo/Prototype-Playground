/**
 * Boiler No. 1: the heating plant's furnace, hunched over and walking on its knuckles. Enamel belly, iron pipes for
 * limbs, a grate for a mouth and a pressure gauge for an eye. Everything it does, and everything you do to it, drives the
 * needle round. At the red end it has to let go: the biggest thing it does, and then the longest rest.
 */
import * as THREE from 'three';
import { clamp, dist, lerp, Spring, TAU } from '../core/math';
import type { Foe, FoeDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { Rig, rigModel } from '../look/rig';
import type { Lamp, Stage } from '../look/stage';
import { BossBody, bossDef, Feet, limb, local, Mind, mindOf, Spring3, world, type Act } from './boss-kit';

const VENT_R = 6.2;
const STEAM_R = 6.8;
const STEAM_ARC = 56;

interface Patch {
  x: number;
  z: number;
  r: number;
  t: number;
  life: number;
  mesh: THREE.Mesh;
}

// ───────────────────────────── the script ─────────────────────────────

class Boiler extends Mind {
  press = 0.12;
  readonly patches: Patch[] = [];
  private turn = 0;
  private burnt = 0;
  private puff = 0;
  private lastStaff = -8;
  private whistled = false;

  protected *intro(): Act {
    const { f, g } = this;
    this.go('cold');
    yield* this.wait(0.6);
    this.say('The heating season has begun.');
    // pilot light, then the lot
    this.strike('lit', 'light');
    g.fx.burst('ember', ...world(f, 0, 1.4, 1.5), { power: 0.5, n: 8 });
    yield* this.wait(0.9);
    this.strike('rise', 'rise');
    yield* this.wait(0.75);
    this.thump(0.55);
    this.wave(f.x, f.z, { r: 1.5, end: 5, bite: 0, speed: 8 });
    this.steam(10, 3.4, 0.7);
    yield* this.wait(0.5);
  }

  protected *pick(): Act {
    const { g } = this;
    if (this.press >= 1) {
      yield* this.vent();
      return;
    }
    const n = this.turn++;
    const p = this.phase;
    if (p > 1 && this.adds.filter((a) => !a.dead).length < 2 && g.time - this.lastStaff > 24) yield* this.call();
    else if (p === 1) {
      if (n % 3 === 0) yield* this.cone();
      else if (n % 3 === 1) yield* this.coal(4);
      else yield* this.charge(1);
    } else if (p === 2) {
      if (n % 4 === 0) yield* this.stamp(2);
      else if (n % 4 === 1) {
        yield* this.coal(5);
        yield* this.cone();
      } else if (n % 4 === 2) yield* this.charge(1);
      else yield* this.cone();
    } else if (n % 3 === 0) yield* this.charge(2);
    else if (n % 3 === 1) yield* this.stamp(3);
    else {
      yield* this.coal(7);
      yield* this.cone();
    }
    if (this.press < 1) yield* this.walk(p === 1 ? 0.9 : p === 2 ? 0.7 : 0.45);
  }

  protected *change(phase: number): Act {
    const { f, g } = this;
    this.press = Math.max(this.press, 0.45);
    this.strike('roar', 'roar');
    this.say(phase === 2 ? 'Pressure is normal.' : 'Pressure is still normal.');
    g.fx.burst('glass', ...world(f, 0, 2.8, 1.3), { power: 0.8, n: 10 });
    yield* this.wait(0.45);
    this.thump(0.7);
    this.steam(16, 2.2, 1);
    this.wave(f.x, f.z, { r: 1.6, end: 10, speed: 6.4, bite: 0.7 });
    yield* this.wait(0.8);
  }

  guard(amount: number): number {
    const n = super.guard(amount);
    // beating on it is stoking it
    if (!this.busy && this.open <= 0) this.press = Math.min(1, this.press + (1.9 * n) / this.f.hpMax);
    return n;
  }

  protected tick(dt: number): void {
    const { f, g } = this;
    if (!this.busy && this.open <= 0) this.press = Math.min(1, this.press + dt * (0.012 + this.phase * 0.005));
    f.mem.press = this.press;
    if (this.press > 0.78 && !this.whistled) {
      this.whistled = true;
      g.bus.emit('tell', { foe: f, kind: 'whistle' });
    } else if (this.press < 0.5) this.whistled = false;
    if ((this.puff -= dt) <= 0 && f.state !== 'cold') {
      this.puff = lerp(0.34, 0.12, this.press);
      const [x, y, z] = world(f, 0.55, 3.7, -0.9);
      g.fx.burst(this.press > 0.7 && g.rng() < 0.6 ? 'steam' : 'smoke', x, y, z, { power: 0.15 + 0.3 * this.press, n: 1 });
    }
    // hot coals
    const h = g.hero;
    this.burnt -= dt;
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const q = this.patches[i];
      q.t += dt;
      const k = Math.min(1, q.t / 0.12) * clamp((q.life - q.t) / 0.7, 0, 1);
      q.mesh.scale.set(k * q.r, k, k * q.r);
      if (q.t > q.life) {
        q.mesh.removeFromParent();
        this.patches.splice(i, 1);
      } else if (this.burnt <= 0 && k > 0.6 && dist(h.x, h.z, q.x, q.z) < q.r) {
        if (this.bite(0.28, q.x, q.z, { push: 2.5 })) this.burnt = 0.55;
        this.burst('ember', h.x, 0.3, h.z, { power: 0.3, n: 4 });
      }
    }
  }
  cancel(): void {
    super.cancel();
    for (const q of this.patches.splice(0)) q.mesh.removeFromParent();
  }
  private steam(n: number, y: number, power: number): void {
    const { f, g } = this;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + g.rng.range(-0.2, 0.2);
      this.burst('steam', f.x + Math.sin(a) * 1.3, y, f.z + Math.cos(a) * 1.3, { dx: Math.sin(a), dz: Math.cos(a), power, n: 2 });
    }
  }

  protected end(): void {
    const { f, g } = this;
    this.say('Heating is off until further notice.');
    const at = (s: number, fn: () => void) => g.after(s, fn);
    at(0.35, () => this.steam(8, 2.4, 0.6));
    at(0.75, () => {
      this.thump(0.9);
      this.steam(18, 1.8, 1);
      this.burst('ember', f.x, 1.8, f.z, { power: 1, n: 24 });
      this.burst('spark', f.x, 2, f.z, { power: 1, n: 16 });
      g.fx.ring(f.x, f.z, 6, 0xffc070, 0.5);
    });
    at(1.5, () => {
      this.thump(0.6);
      this.burst('dust', f.x, 0.3, f.z, { power: 1, n: 18 });
      g.fx.mark('scorch', f.x, f.z, 3);
    });
    at(2.1, () => this.burst('ember', f.x, 0.6, f.z, { power: 0.4, n: 10 }));
  }

  // ─────────────── movement ───────────────

  private *walk(seconds: number): Act {
    const { f, g } = this;
    this.go('walk');
    const speed = [1.7, 2.1, 2.7][this.phase - 1];
    yield* this.wait(seconds, (dt) => {
      const h = this.toHero();
      this.face(dt, 2);
      const r = h.d > 6 ? g.route(f.x, f.z) : { x: h.dx, z: h.dz };
      const k = clamp((h.d - 3.2) / 1.2, 0, 1) * speed;
      f.wx = r.x * k + clamp((this.room.x - f.x) * 0.12, -0.8, 0.8);
      f.wz = r.z * k + clamp((this.room.z - f.z) * 0.12, -0.8, 0.8);
      this.trample(f.x, f.z, f.r + 0.25);
    });
    f.wx = f.wz = 0;
  }
  /** From the view, when a fist or foot comes down. */
  footfall(x: number, z: number, big: boolean): void {
    const { f, g } = this;
    if (f.dead) return;
    this.burst('dust', x, 0.1, z, { power: big ? 0.25 : 0.12, n: big ? 3 : 2 });
    if (big) {
      g.bus.emit('foeAct', { foe: f, kind: 'step' });
      if (f.state === 'walk') this.thump(0.12, x, z);
    }
  }

  // ─────────────── attacks ───────────────

  /** A long breath in, then the grate opens. Walk round it, not away. */
  private *cone(): Act {
    const { f, g } = this;
    const m = this.mark(g.fx.fan(f.x, f.z, f.yaw, STEAM_R, STEAM_ARC));
    yield* this.wind('steamUp', 'steam', 1.05, [], (k, dt) => {
      if (k < 0.7) this.face(dt, 1.8);
      m.move(f.x, f.z, f.yaw);
      m.set(k);
    });
    this.strike('steam', 'steam');
    let next = 0;
    const turn = [0.45, 0.7, 0.95][this.phase - 1];
    yield* this.wait(1.25, (dt, k) => {
      this.face(dt, turn);
      m.move(f.x, f.z, f.yaw);
      const r = STEAM_R * Math.min(1, k * 5 + 0.25);
      for (let i = 0; i < 2; i++) {
        const a = f.yaw + ((g.rng() - 0.5) * STEAM_ARC * Math.PI) / 200;
        const q = g.rng.range(1.6, r * 0.75);
        this.burst('steam', f.x + Math.sin(a) * q, 0.5 + q * 0.08, f.z + Math.cos(a) * q, { dx: Math.sin(a) * 1.6, dz: Math.cos(a) * 1.6, power: 0.55, n: 2 });
      }
      next -= dt;
      if (next <= 0 && g.heroInFan(f.x, f.z, f.yaw, r - 0.3, STEAM_ARC - 8) && this.bite(0.6, f.x, f.z, { push: 5, status: 'damp' })) next = 0.5;
    });
    this.unmark(m);
    this.press = Math.min(1, this.press + 0.04);
    yield* this.rest('puffed', 1.35, 'puff');
  }

  /** Shovels its own dinner at you. What lands keeps burning. */
  private *coal(n: number): Act {
    const { f, g } = this;
    const h = g.hero;
    yield* this.wind('coalUp', 'coal', 0.85, [], (_k, dt) => this.face(dt, 2));
    this.strike('coal', 'coal');
    for (let i = 0; i < n; i++) {
      f.mem.toss = g.time;
      const lead = i % 2 ? 0.8 : 0.1;
      const a = g.rng.range(0, TAU);
      const off = i % 3 === 2 ? g.rng.range(1.6, 3) : g.rng.range(0, 0.6);
      const p = this.inside(h.x + h.vx * lead + Math.sin(a) * off, h.z + h.vz * lead + Math.cos(a) * off, 1);
      g.bus.emit('foeAct', { foe: f, kind: 'toss' });
      this.fall({
        x: p.x, z: p.z, r: 1.35, time: 1.15, bite: 0.8, from: world(f, 1.1, 3.2, 0.9), apex: 2.4, spin: 9, geometry: lump(),
        then: (x, z) => {
          this.burst('ember', x, 0.3, z, { power: 0.6, n: 9 });
          g.bus.emit('foeAct', { foe: f, kind: 'thud' });
          this.thump(0.25, x, z);
          this.patch(x, z);
        },
      });
      yield* this.wait(0.24, (dt) => this.face(dt, 2));
    }
    this.press = Math.min(1, this.press + 0.05);
    this.go('puffed');
    yield* this.wait(0.55);
  }
  private patch(x: number, z: number): void {
    const { g } = this;
    if (this.patches.length >= 10) this.patches[0].life = Math.min(this.patches[0].life, this.patches[0].t + 0.6);
    const mesh = new THREE.Mesh(embers(), g.stage.matLoose);
    mesh.position.set(x, g.land.heightAt(x, z) + 0.02, z);
    mesh.rotation.y = g.rng() * 6;
    mesh.scale.setScalar(0.01);
    g.stage.scene.add(mesh);
    this.patches.push({ x, z, r: 1.15, t: 0, life: 3.8 + this.phase * 1.1, mesh });
  }

  /** Both fists, then the floor passes it on. */
  private *stamp(times: number): Act {
    const { f, g } = this;
    for (let i = 0; i < times; i++) {
      const at = () => world(f, 0, 0, 1.5);
      const [x0, , z0] = at();
      const m = this.mark(g.fx.circle(x0, z0, 3.1));
      yield* this.wind('stampUp', 'stamp', i ? 0.95 : 1.1, [m], (k, dt) => {
        if (k < 0.7) this.face(dt, 2.4);
        const [x, , z] = at();
        m.move(x, z);
      });
      const [x, , z] = at();
      this.strike('stamp', 'slam');
      if (g.heroIn(x, z, 2.9)) this.bite(1.1, x, z, { push: 9 });
      this.wave(x, z, { r: 2.4, end: 11, speed: 6.6, bite: 0.75 });
      this.trample(x, z, 2.8);
      this.burst('dust', x, 0.2, z, { power: 0.8, n: 12 });
      this.burst('chip', x, 0.2, z, { power: 0.6, n: 8 });
      g.fx.mark('scratch', x, z, 1.1);
      this.thump(0.6, x, z);
      // a dodge takes a second and a half to come back, so that's how often it may ask for one
      yield* this.wait(i < times - 1 ? 0.6 : 0.2);
    }
    this.press = Math.min(1, this.press + 0.06);
    yield* this.rest('stamped', 1.5, 'puff');
  }

  /** Head down, straight line. Be somewhere a wall is behind. */
  private *charge(times: number): Act {
    const { f, g } = this;
    for (let i = 0; i < times; i++) {
      const long = () => Math.max(3, this.clearTo(f.x, f.z, f.yaw, f.r));
      let m = this.mark(g.fx.lane(f.x, f.z, f.yaw, Math.min(long(), 12), 3.1));
      let locked = false;
      yield* this.wind('chargeUp', 'charge', i ? 0.85 : 1.25, [], (k, dt) => {
        if (k < 0.6) this.face(dt, 2.8);
        else if (!locked) {
          // it has made up its mind: draw the line as far as the wall
          locked = true;
          this.unmark(m);
          m = this.mark(g.fx.lane(f.x, f.z, f.yaw, long(), 3.1));
        }
        m.move(f.x, f.z, f.yaw);
        m.set(k);
      });
      this.unmark(m);
      this.strike('charge', 'charge');
      const dx = Math.sin(f.yaw);
      const dz = Math.cos(f.yaw);
      const x0 = f.x;
      const z0 = f.z;
      const room = long();
      let hit = false;
      let slow = 0;
      for (let t = 0; t < 2.6; ) {
        const px = f.x;
        const pz = f.z;
        f.wx = dx * 13;
        f.wz = dz * 13;
        this.trample(f.x + dx * 0.6, f.z + dz * 0.6, f.r + 0.4);
        const dt = yield;
        t += dt;
        const went = (f.x - px) * dx + (f.z - pz) * dz;
        slow = t > 0.25 && went < 4 * dt ? slow + dt : 0;
        if (!hit && g.heroIn(f.x + dx * 0.5, f.z + dz * 0.5, f.r + 0.1)) {
          const s = Math.sign((g.hero.x - f.x) * dz - (g.hero.z - f.z) * dx) || 1;
          hit = this.bite(1.15, g.hero.x - dx - dz * s, g.hero.z - dz + dx * s, { push: 13 });
        }
        if (slow > 0.04 || dist(f.x, f.z, x0, z0) > room - f.r - 0.15) break;
      }
      f.wx = f.wz = 0;
      f.vx = f.vz = 0;
      const wx = f.x + dx * f.r;
      const wz = f.z + dz * f.r;
      f.kx = -dx * 5;
      f.kz = -dz * 5;
      this.burst('dust', wx, 1, wz, { power: 1, n: 16, dx: -dx, dz: -dz });
      this.burst('chip', wx, 1.6, wz, { power: 1, n: 14, dx: -dx, dz: -dz });
      this.burst('spark', wx, 1.6, wz, { power: 0.8, n: 10, dx: -dx, dz: -dz });
      g.bus.emit('foeAct', { foe: f, kind: 'crash' });
      this.thump(0.8, wx, wz);
      // walls are the quickest way to heat it up
      this.press = Math.min(1, this.press + 0.24);
      if (i < times - 1) {
        this.go('crash');
        yield* this.wait(0.55);
      } else {
        this.say('That wall was approved.');
        yield* this.rest('crash', 2.5);
      }
    }
  }

  private *call(): Act {
    const { f, g } = this;
    this.lastStaff = g.time;
    yield* this.wind('coalUp', 'call', 0.8, [], (_k, dt) => this.face(dt, 1.5));
    this.say('Stokers to the boiler room.', false);
    const [x, , z] = world(f, 0, 0, 1.7);
    this.open = 1.9;
    this.strike('puffed', 'staff');
    this.staff('meter', 3, x, z, f.yaw);
    yield* this.wait(0.5);
    this.staff('sweeper', this.phase - 1, x, z, f.yaw);
    yield* this.wait(1.4);
  }

  /** The whole head of steam at once. Get well back, then get stuck in. */
  private *vent(): Act {
    const { f, g } = this;
    this.say('Do not stand near the boiler.');
    // out to the middle first: room to run in every direction
    this.go('walk');
    const { x, z } = this.room;
    for (let t = 0; t < 1.8 && dist(f.x, f.z, x, z) > 2.2; ) {
      const d = dist(f.x, f.z, x, z);
      f.wx = ((x - f.x) / d) * 4;
      f.wz = ((z - f.z) / d) * 4;
      this.trample(f.x, f.z, f.r + 0.25);
      t += yield;
    }
    f.wx = f.wz = 0;
    const m = this.mark(g.fx.circle(f.x, f.z, VENT_R));
    let hiss = 0;
    yield* this.wind('ventUp', 'vent', 1.75, [m], (k, dt) => {
      m.move(f.x, f.z);
      if ((hiss -= dt) <= 0) {
        hiss = lerp(0.16, 0.05, k);
        this.steam(2, g.rng.range(0.8, 3), 0.3);
      }
    });
    this.strike('vent', 'vented');
    if (g.heroIn(f.x, f.z, VENT_R - 0.25)) this.bite(1.35, f.x, f.z, { push: 14 });
    this.trample(f.x, f.z, VENT_R - 1);
    this.thump(1);
    this.steam(22, 1.4, 1);
    this.burst('ember', f.x, 2.4, f.z, { power: 1, n: 16 });
    g.fx.ring(f.x, f.z, VENT_R, 0xffe8d0, 0.4);
    g.fx.mark('scorch', f.x, f.z, 2.4);
    // the ring comes after, from the middle, so whoever just got clear sees it coming
    yield* this.wait(0.35);
    const waves = Math.min(2, this.phase);
    for (let i = 0; i < waves; i++) {
      this.wave(f.x, f.z, { r: 2, end: 12, speed: 7, bite: 0.75 });
      this.steam(8, 1.6, 0.8);
      yield* this.wait(i < waves - 1 ? 1.55 : 0.4);
    }
    this.press = 0;
    yield* this.rest('spent', 4.4);
    yield* this.wait(0.3);
  }
}

let coalGeo: THREE.BufferGeometry | null = null;
const lump = () => (coalGeo ??= new Shape().lump(0.36, { color: 0x3a2622, tile: 'gravel' }).lump(0.27, { at: [0.12, 0.14, 0.12], color: 0xffa050, tile: 'ember', glow: 1 }).lump(0.2, { at: [-0.2, 0.05, -0.1], color: 0xffa050, tile: 'ember', glow: 1 }).build());
let emberGeo: THREE.BufferGeometry | null = null;
/** Unit radius: a bright ragged disc with lumps in it. */
const embers = () => {
  if (emberGeo) return emberGeo;
  const s = new Shape().cyl(0.94, 1, 0.05, { at: [0, 0.025, 0], color: 0xffe2c0, tile: 'plain', glow: 1, sides: 11, bend: 0.03 }).cyl(0.84, 0.9, 0.08, { at: [0, 0.04, 0], color: 0xff7a3a, tile: 'ember', glow: 0.95, sides: 9, uv: 0.8 });
  for (let i = 0; i < 6; i++) s.lump(0.1 + (i % 3) * 0.045, { at: [Math.sin(i * 2.4) * 0.5, 0.1, Math.cos(i * 2.4) * (0.2 + i * 0.09)], color: i % 2 ? 0x2c1c1a : 0xffb060, tile: i % 2 ? 'gravel' : 'ember', glow: i % 2 ? 0 : 1 });
  return (emberGeo = s.build());
};

// ───────────────────────────── the body ─────────────────────────────

/** Pale green stove enamel: cream goes orange beside its own fire, and orange belongs to the Fitter. */
const ENAMEL = 0xbccdb8;
const SOOT = 0x4a3c36;
const IRON = 0x34303a;
const IRON_LIT = 0x5c5660;
const BRASS = 0xd9ac4e;
const YELLOW = 0xe0b030;
const FIRE = 0xffa24a;
const UP = 1.3;
const LOW = 1.45;
const THIGH = 0.75;
const SHIN = 0.85;
/** Left fist, right fist, right foot, left foot: diagonal pairs move together. */
const REST: V3[] = [[1.85, 0, 1.35], [-1.85, 0, 1.35], [-0.85, 0, -0.85], [0.85, 0, -0.85]];

function build() {
  const hull = new Shape()
    .lathe([[0.001, -1.28], [0.62, -1.24], [1.2, -1.0], [1.4, -0.35], [1.37, 0.4], [1.08, 1.0], [0.55, 1.28], [0.001, 1.34]], { color: SOOT, top: ENAMEL, tile: 'enamel', sides: 10, uv: 0.7 })
    .cyl(1.43, 1.44, 0.17, { at: [0, -0.62, 0], color: IRON, top: IRON_LIT, tile: 'steel', sides: 10, open: true })
    .cyl(1.33, 1.4, 0.15, { at: [0, 0.5, 0], color: IRON, top: IRON_LIT, tile: 'steel', sides: 10, open: true })
    // the mouth
    .box(1.5, 1.0, 0.42, { at: [0, -0.18, 1.2], color: IRON, top: IRON_LIT, tile: 'steel' })
    .box(1.62, 0.12, 0.34, { at: [0, 0.35, 1.2], color: IRON, top: 0x77707a, tile: 'steel' })
    .quad([-0.58, -0.56, 1.42], [0.58, -0.56, 1.42], [0.58, 0.2, 1.42], [-0.58, 0.2, 1.42], { color: FIRE, tile: 'ember', glow: 1, uv: 0 })
    .box(1.3, 0.12, 0.5, { at: [0, -0.7, 1.32], color: 0x2a262e, top: IRON, tile: 'steel' })
    // shoulders
    .cyl(0.44, 0.5, 0.34, { at: [1.3, 0.42, 0.3], rot: [0, 0, -1.2], color: IRON, top: IRON_LIT, tile: 'steel', sides: 7 })
    .cyl(0.44, 0.5, 0.34, { at: [-1.3, 0.42, 0.3], rot: [0, 0, 1.2], color: IRON, top: IRON_LIT, tile: 'steel', sides: 7 })
    // a feed pipe round the side
    .tube([[-1.1, -0.9, 0.5], [-1.55, -0.6, -0.1], [-1.5, 0.3, -0.5], [-0.9, 1.0, -0.6]], 0.11, { color: 0x6e4a40, top: 0x94685a, tile: 'pipe', sides: 5, steps: 5 })
    // flue: up, then a bent elbow
    .tube([[0.55, 0.9, -0.35], [0.58, 1.75, -0.45], [0.55, 2.05, -0.7], [0.5, 2.2, -1.05]], 0.27, { color: IRON, top: IRON_LIT, tile: 'rust', sides: 6, steps: 5 })
    .cyl(0.36, 0.36, 0.13, { at: [0.57, 1.55, -0.42], color: 0x8a5030, tile: 'rust', sides: 6 });
  // the hump: a coal hopper
  const hopper = new Shape().box(1.5, 0.75, 0.95, { at: [0, 0.1, 0], color: 0x3c3640, top: 0x625a66, tile: 'rust', taper: [1.18, 1.15] });
  for (const [x, y, z, r] of [[-0.42, 0.55, 0.05, 0.4], [0.3, 0.52, 0.16, 0.36], [0.05, 0.62, -0.2, 0.42], [0.6, 0.48, -0.18, 0.28], [-0.62, 0.46, -0.25, 0.26]] as const) hopper.lump(r, { at: [x, y, z], rot: [x * 5, y * 3, z * 7], color: 0x1f1a22, top: 0x4a4452, tile: 'gravel' });

  const door = new Shape().box(1.24, 0.09, 0.08, { at: [0.6, 0.38, 0], color: IRON_LIT, tile: 'steel' }).box(1.24, 0.09, 0.08, { at: [0.6, -0.38, 0], color: IRON_LIT, tile: 'steel' });
  for (let i = 0; i < 5; i++) door.box(0.09, 0.8, 0.07, { at: [0.06 + i * 0.27, 0, 0], color: IRON, top: IRON_LIT, tile: 'steel' });

  const gauge = new Shape()
    .cyl(0.62, 0.66, 0.2, { rot: [Math.PI / 2, 0, 0], color: 0xa87a2c, top: BRASS, tile: 'chrome', sides: 12 })
    .geo(new THREE.CircleGeometry(0.53, 12), { at: [0, 0, 0.11], color: 0xfff4d8, tile: 'plain', glow: 0.5 });
  // ticks, and the part of the dial nobody is meant to see used
  for (let i = 0; i <= 6; i++) {
    const a = 2.36 - (i / 6) * 4.72;
    gauge.box(0.05, 0.13, 0.01, { at: [Math.sin(-a) * -0.42 * -1, Math.cos(a) * 0.42, 0.118], rot: [0, 0, a], color: 0x3a2c28, tile: 'plain' });
  }
  gauge.geo(new THREE.RingGeometry(0.3, 0.52, 4, 1, Math.PI / 2 - 2.36, 1.35), { at: [0, 0, 0.114], color: 0xe04a28, tile: 'plain', glow: 0.7 });
  const needle = new Shape().box(0.075, 0.5, 0.03, { at: [0, 0.18, 0.16], color: 0x1c1518, tile: 'plain', taper: 0.4 }).cyl(0.09, 0.09, 0.08, { at: [0, 0, 0.16], rot: [Math.PI / 2, 0, 0], color: 0x1c1518, tile: 'plain', sides: 5 });

  const cap = new Shape().cone(0.42, 0.28, { at: [0, 0.1, 0], color: IRON, top: 0x8a5030, tile: 'rust', sides: 6 });
  const valve = new Shape().cyl(0.12, 0.16, 0.36, { at: [0, 0.16, 0], color: BRASS, tile: 'chrome', sides: 6 }).box(0.75, 0.07, 0.07, { at: [-0.25, 0.36, 0], color: IRON_LIT, tile: 'steel' }).ball(0.17, { at: [-0.6, 0.3, 0], color: YELLOW, tile: 'grime', seg: 5 });
  // hidden just under the enamel until it's hot enough to show
  const seams = new Shape()
    .cyl(1.4, 1.42, 0.13, { at: [0, -0.18, 0], color: FIRE, tile: 'ember', glow: 1, sides: 10, open: true })
    .cyl(1.02, 1.2, 0.2, { at: [0, 0.86, 0], color: FIRE, tile: 'ember', glow: 1, sides: 10, open: true })
    .cyl(1.24, 1.12, 0.14, { at: [0, -0.98, 0], color: FIRE, tile: 'ember', glow: 1, sides: 10, open: true });

  const upper = (copper: boolean) =>
    new Shape()
      .cyl(0.27, 0.27, UP, { at: [0, -UP / 2, 0], color: copper ? 0x654238 : IRON, top: copper ? 0x946656 : IRON_LIT, tile: 'pipe', sides: 6, open: true })
      .cyl(0.38, 0.38, 0.17, { at: [0, -UP + 0.06, 0], color: IRON_LIT, tile: 'steel', sides: 7 });
  const lower = new Shape()
    .cyl(0.31, 0.38, LOW - 0.25, { at: [0, -LOW / 2, 0], color: 0xa89a7c, top: 0xd8ccb0, tile: 'canvas', sides: 7, open: true })
    .cyl(0.38, 0.39, 0.12, { at: [0, -0.5, 0], color: BRASS, tile: 'steel', sides: 7, open: true })
    .cyl(0.41, 0.42, 0.12, { at: [0, -1.0, 0], color: BRASS, tile: 'steel', sides: 7, open: true });
  // knuckles: a stopcock wheel on the left, a coal bucket on the right
  const wheel = new Shape().torus(0.55, 0.14, { at: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], color: 0xb88a1c, top: YELLOW, tile: 'grime', seg: 8, sides: 4 }).box(1.05, 0.12, 0.14, { at: [0, 0.18, 0], color: YELLOW, tile: 'grime' }).box(0.14, 0.12, 1.05, { at: [0, 0.18, 0], color: YELLOW, tile: 'grime' }).cyl(0.24, 0.3, 0.42, { at: [0, 0.3, 0], color: IRON_LIT, tile: 'steel', sides: 6 });
  const bucket = new Shape().box(0.95, 0.62, 0.95, { at: [0, 0.32, 0], color: 0x4a4650, top: 0x7a7480, tile: 'steel', taper: 0.72 }).box(1.1, 0.14, 1.1, { at: [0, 0.08, 0], color: YELLOW, tile: 'hazard' });
  for (let i = 0; i < 3; i++) bucket.box(0.2, 0.18, 0.3, { at: [(i - 1) * 0.36, 0.08, 0.62], color: 0x9a949c, tile: 'steel' });

  const leg = new Shape().cyl(0.24, 0.24, THIGH, { at: [0, -THIGH / 2, 0], color: IRON, top: IRON_LIT, tile: 'pipe', sides: 6, open: true });
  const shin = new Shape().cyl(0.22, 0.26, SHIN, { at: [0, -SHIN / 2, 0], color: IRON, top: IRON_LIT, tile: 'pipe', sides: 6, open: true }).cyl(0.33, 0.33, 0.16, { color: IRON_LIT, tile: 'steel', sides: 6 });
  const foot = new Shape().box(0.62, 0.3, 0.85, { at: [0, 0.15, 0.1], color: IRON, top: IRON_LIT, tile: 'steel', taper: 0.7 }).box(0.22, 0.2, 0.3, { at: [-0.2, 0.1, 0.55], color: BRASS, tile: 'chrome' }).box(0.22, 0.2, 0.3, { at: [0.2, 0.1, 0.55], color: BRASS, tile: 'chrome' });

  return rigModel({
    hull: { at: [0, 1.85, 0], shape: hull },
    seams: { parent: 'hull', shape: seams },
    hopper: { parent: 'hull', at: [-0.12, 0.85, -0.95], rot: [-0.28, 0, 0], shape: hopper },
    door: { parent: 'hull', at: [-0.6, -0.18, 1.47], shape: door },
    gauge: { parent: 'hull', at: [0, 0.98, 0.98], rot: [-0.62, 0, 0], shape: gauge },
    needle: { parent: 'gauge', shape: needle },
    cap: { parent: 'hull', at: [0.5, 2.22, -1.12], rot: [-1.1, 0, 0], shape: cap },
    valve: { parent: 'hull', at: [-0.62, 1.1, 0], shape: valve },
    aU: { shape: upper(false) },
    aL: { shape: lower },
    wheel: { shape: wheel },
    bU: { shape: upper(true) },
    bL: { shape: lower },
    bucket: { shape: bucket },
    tR: { shape: leg },
    sR: { shape: shin },
    fR: { shape: foot },
    tL: { shape: leg },
    sL: { shape: shin },
    fL: { shape: foot },
  });
}
let model: ReturnType<typeof build> | null = null;

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const pole = new THREE.Vector3();

class Stove extends BossBody {
  private r;
  private feet = new Feet(REST, { stride: 0.95, time: 0.24, lift: 0.6, groups: 2 });
  private y = new Spring(0.95, 80, 11);
  private pitch = new Spring(0.2, 80, 9);
  private roll = new Spring(0, 60, 7);
  private swell = new Spring(1, 200, 12);
  private door = new Spring(0, 150, 7);
  private hop = new Spring(0, 160, 7);
  private dial = new Spring(0, 60, 5);
  private fl = new Spring3(1.85, 0, 1.35, 90, 12);
  private fr = new Spring3(-1.85, 0, 1.35, 90, 12);
  private capK = new Spring(0, 220, 9);
  private glow: Lamp;

  constructor(stage: Stage, f: Foe) {
    super(stage, f);
    this.r = this.own(new Rig((model ??= build()), stage));
    this.glow = this.lamp(7.5, 0xff8a3c);
  }

  pose(f: Foe, dt: number, t: number): void {
    if (f.dead) return this.die(f, dt, t);
    const s = f.state;
    const n = this.r.node;
    this.r.reset();
    const tell = f.tell;
    const st = f.st;
    const press = f.mem.press ?? 0.2;
    const hot = clamp(1 - st / 0.3, 0, 1);
    const ph = f.mem.phase ?? 1;

    let y = 1.85;
    let pitch = 0.1;
    let roll = 0;
    let swell = 1;
    let shake = press > 0.75 ? 0.012 : 0;
    let door = 0;
    let fire = 0.8 + 0.2 * press;
    /** Fists: null = planted where the feet code says. */
    let L: V3 | null = null;
    let R: V3 | null = null;
    let stiff = 120;
    let capUp = 0.1 + 0.25 * press;

    if (s === 'cold') {
      y = 1.0;
      pitch = 0.35;
      fire = 0;
      L = [1.35, 0.05, 1.1];
      R = [-1.35, 0.05, 1.1];
    } else if (s === 'lit') {
      y = 1.0;
      pitch = 0.35;
      fire = clamp(st * 1.4, 0, 1);
      shake = 0.02;
      L = [1.35, 0.05, 1.1];
      R = [-1.35, 0.05, 1.1];
    } else if (s === 'rise' || s === 'roar') {
      const k = clamp(st / 0.4, 0, 1);
      y = lerp(1.2, 2.4, k);
      pitch = lerp(0.5, -0.4, k);
      if (st > 0.55) {
        y = 1.6;
        pitch = 0.35;
      } else {
        L = [2.3, 2 + k, 1];
        R = [-2.3, 2 + k, 1];
      }
      door = 0.6;
      capUp = 1;
      shake = 0.025;
    } else if (s === 'steamUp') {
      y = 1.95 + 0.15 * tell;
      pitch = 0.2 - 0.6 * tell;
      swell = 1 + 0.07 * tell;
      shake = 0.02 * tell;
      capUp = 0;
      fire = 1.2;
    } else if (s === 'steam') {
      y = 1.65;
      pitch = 0.36;
      door = 1;
      shake = 0.035;
      swell = 0.97;
      fire = 1.3;
    } else if (s === 'puffed' || s === 'stamped') {
      const b = Math.sin(t * 6);
      y = 1.5 + 0.05 * b;
      pitch = 0.45;
      door = 0.75;
      swell = 1 + 0.02 * b;
      fire = 0.6;
    } else if (s === 'coalUp') {
      // bucket back over the shoulder into the hopper
      R = [-0.7 - 0.5 * tell, 1.2 + 2.1 * tell, 1.4 - 2.3 * tell];
      pitch = 0.2 - 0.25 * tell;
      roll = 0.16 * tell;
      stiff = 90;
    } else if (s === 'coal') {
      const k = clamp((t - (f.mem.toss ?? 0)) / 0.24, 0, 1);
      R = k < 0.35 ? [-0.7, 2.4, 2.2] : [-1.2, 3.1, -0.4];
      pitch = 0.12 + 0.2 * (1 - k);
      roll = 0.1;
      stiff = 420;
    } else if (s === 'stampUp') {
      y = 1.85 + 0.75 * tell;
      pitch = 0.2 - 0.75 * tell;
      L = [1.35, 0.6 + 3.7 * tell, 1.3 - 0.4 * tell];
      R = [-1.35, 0.6 + 3.7 * tell, 1.3 - 0.4 * tell];
      if (tell > 0.8) shake = 0.02;
    } else if (s === 'stamp') {
      y = 1.4;
      pitch = 0.55;
      L = [0.95, 0, 1.95];
      R = [-0.95, 0, 1.95];
      stiff = 900;
      door = 0.3;
    } else if (s === 'chargeUp') {
      // paws the ground
      const paw = (st * 2.4) % 1;
      y = 1.6 - 0.15 * tell;
      pitch = 0.3 + 0.3 * tell;
      R = [-1.7, paw < 0.4 ? 0.5 * Math.sin((paw / 0.4) * Math.PI) : 0, 1.7 - (paw < 0.4 ? 0 : (paw - 0.4) * 1.5)];
      shake = 0.015 + 0.015 * tell;
      capUp = 0.8;
      fire = 1.2;
    } else if (s === 'charge') {
      y = 1.7 + 0.15 * Math.sin(st * 22);
      pitch = 0.62;
      capUp = 1;
      fire = 1.3;
    } else if (s === 'crash') {
      const w = Math.sin(st * 7) * Math.exp(-st * 0.6);
      y = 1.2;
      pitch = -0.12 - 0.35 * hot + 0.05 * w;
      roll = 0.14 * w;
      door = 0.9 + 0.2 * w;
      L = [2.1, 0, 0.6];
      R = [-2.1, 0, 0.9];
      fire = 0.7;
    } else if (s === 'ventUp') {
      y = 1.55 - 0.15 * tell;
      pitch = 0.3;
      swell = 1 + 0.15 * tell * tell + 0.02 * Math.sin(t * 30) * tell;
      shake = 0.02 + 0.05 * tell;
      L = [1.15, 1.15, 1.75];
      R = [-1.15, 1.15, 1.75];
      capUp = 0;
      fire = 1.2 + 0.3 * tell;
    } else if (s === 'vent') {
      y = 2.35;
      pitch = -0.35;
      swell = 0.93;
      door = 1.2;
      shake = 0.05 * clamp(1 - st, 0, 1);
      L = [2.7, 2.9, 0.2];
      R = [-2.7, 2.9, 0.2];
      stiff = 260;
      capUp = 1.6;
      fire = 1.5;
    } else if (s === 'spent') {
      const b = Math.sin(t * 3.4);
      y = 1.12 + 0.05 * b;
      pitch = 0.6 + 0.03 * b;
      roll = 0.07;
      door = 1.1;
      swell = 0.95 + 0.02 * b;
      L = [1.7, 0, 2.05];
      R = [-1.5, 0, 2.2];
      stiff = 70;
      fire = 0.4;
    } else y = 1.85 + 0.03 * Math.sin(t * 2.2);

    const c = Math.cos(f.yaw);
    const sn = Math.sin(f.yaw);
    const vz = f.vx * sn + f.vz * c;
    const vx = f.vx * c - f.vz * sn;
    // fists and feet: planted ones carry the body between them
    const m = mindOf<Boiler>(f);
    this.feet.o.time = s === 'charge' ? 0.12 : 0.24;
    this.feet.o.stride = s === 'charge' ? 1.5 : 0.95;
    this.feet.step(f, dt, 1, (i, x, z) => m?.footfall?.(x, z, i < 2), f.enc ? 0 : 1);
    const P = this.feet.at.map((p) => local(f, p.x, f.y + p.y, p.z));
    const step = (P[0].y - P[1].y) * 0.14;
    n.hull.position.set(Math.sin(t * 77) * shake, this.y.step(y + (P[0].y + P[1].y) * 0.09, dt), Math.sin(t * 91 + 2) * shake + (s === 'charge' ? 0.3 : 0));
    n.hull.rotation.set(this.pitch.step(pitch + vz * 0.02 + f.ouch * 0.04, dt), 0, this.roll.step(roll + step - vx * 0.03, dt));
    const w = this.swell.step(swell, dt);
    n.hull.scale.set(w, 1 / Math.sqrt(Math.max(0.7, w)) * (w > 1 ? 1.03 : 1), w);

    // ── the parts that rattle ──
    n.door.rotation.y = -Math.max(0, this.door.step(door, dt)) * 1.9;
    n.hopper.rotation.x = -0.28 + this.hop.step(-this.pitch.v * 0.04, dt);
    n.hopper.position.y += Math.abs(Math.sin(t * 40)) * shake;
    n.cap.rotation.x = -1.1 - this.capK.step(capUp, dt) * 0.8 - Math.abs(Math.sin(t * 31)) * 0.14 * press;
    n.valve.rotation.z = Math.sin(t * 37) * 0.13 * clamp(press * 2 - 1, 0, 1) - this.roll.v * 0.05;
    const spin = s === 'crash' ? Math.sin(st * 13) * 0.35 * Math.exp(-st) : s === 'cold' || s === 'lit' ? -press : 0;
    const k = this.dial.step(clamp(press + spin, 0, 1.04), dt) + Math.sin(t * 43) * 0.012 * press;
    n.needle.rotation.z = 2.36 - k * 4.72;
    // it blinks at you, near enough
    n.gauge.rotation.y = Math.sin(t * 0.9) * 0.1;
    n.gauge.rotation.z = ph === 3 ? 0.2 : 0;
    const glow = clamp((press - 0.45) / 0.55, 0, 1);
    const out = s === 'vent' || s === 'ventUp' ? 1.04 : 0.93 + 0.1 * glow;
    n.seams.scale.set(out, 1, out);

    // ── limbs ──
    n.hull.updateMatrix();
    const fl = L ? this.fl.step(L[0], L[1], L[2], dt, stiff, Math.sqrt(stiff) * 1.25) : this.fl.step(P[0].x, P[0].y, P[0].z, dt, 900, 55);
    const fr = R ? this.fr.step(R[0], R[1], R[2], dt, stiff, Math.sqrt(stiff) * 1.25) : this.fr.step(P[1].x, P[1].y, P[1].z, dt, 900, 55);
    this.arm(n.aU, n.aL, n.wheel, 1, fl);
    this.arm(n.bU, n.bL, n.bucket, -1, fr);
    this.leg(n.tR, n.sR, n.fR, -1, P[2]);
    this.leg(n.tL, n.sL, n.fL, 1, P[3]);

    // ── fire ──
    const [lx, ly, lz] = world(f, 0, n.hull.position.y - 0.4, 2.3);
    Object.assign(this.glow, { x: lx, y: ly, z: lz });
    const fl2 = fire * (1 + 0.5 * glow) * (0.94 + 0.06 * Math.sin(t * 9));
    this.glow.on += (fl2 - this.glow.on) * Math.min(1, dt / 0.1);
    this.heat = clamp(glow * 0.3 + (s === 'ventUp' ? tell * 0.3 : 0), 0, 0.55);
    this.finish(dt);
  }

  private arm(u: THREE.Object3D, l: THREE.Object3D, hand: THREE.Object3D, side: number, p: THREE.Vector3): void {
    const hip = v1.set(1.42 * side, 0.46, 0.32).applyMatrix4(this.r.node.hull.matrix);
    const wrist = v2.copy(p);
    wrist.y += 0.42;
    pole.set(side * 1.2, 0.55, -0.9).normalize();
    // stretch rather than come apart at the elbow
    const reach = hip.distanceTo(wrist);
    const k = Math.max(1, reach / (UP + LOW - 0.12));
    limb(u, l, hip, wrist, UP * k, LOW * k, pole);
    u.scale.set(1, k, 1);
    l.scale.set(1, k, 1);
    hand.position.copy(p);
    v3.subVectors(wrist, l.position).normalize();
    hand.rotation.set(clamp(-v3.z, -1, 1) * 0.6 * Math.min(1, p.y), side * 0.2, clamp(v3.x, -1, 1) * 0.5 * Math.min(1, p.y));
  }
  private leg(u: THREE.Object3D, l: THREE.Object3D, foot: THREE.Object3D, side: number, p: THREE.Vector3): void {
    const hip = v1.set(0.62 * side, -0.95, -0.35).applyMatrix4(this.r.node.hull.matrix);
    const ankle = v2.set(p.x, p.y + 0.24, p.z);
    pole.set(side * 0.9, 0.2, 0.8).normalize();
    const k = Math.max(1, hip.distanceTo(ankle) / (THIGH + SHIN - 0.08));
    limb(u, l, hip, ankle, THIGH * k, SHIN * k, pole);
    u.scale.set(1, k, 1);
    l.scale.set(1, k, 1);
    foot.position.copy(p);
    foot.rotation.set(p.y * 0.5, side * 0.25, 0);
  }

  /** Over-pressure: it swells, pops its door and dial, drops off its limbs, tips over and goes out. */
  private die(f: Foe, dt: number, t: number): void {
    const n = this.r.node;
    const root = this.r.object;
    const L = this.loose;
    const s = f.st;
    if (s < 0.75) {
      const k = s / 0.75;
      n.hull.position.x = Math.sin(t * 80) * 0.07 * k;
      n.hull.scale.set(1 + 0.2 * k * k, 1 + 0.06 * k, 1 + 0.2 * k * k);
      n.needle.rotation.z = 2.36 - 4.72 * ((s * 5) % 1);
      n.seams.scale.set(1.05, 1, 1.05);
      this.heat = 0.6 * k;
      this.glow.on = 1 + k * 1.6;
    } else {
      const q = s - 0.75;
      n.hull.scale.setScalar(lerp(1.2, 0.96, clamp(q / 0.12, 0, 1)));
      L.off(root, n.door, [-2, 5, 6], [8, 3, 2], 0.1);
      L.off(root, n.gauge, [0.8, 8, 3.5], [5, 6, 2], 0.2);
      L.off(root, n.cap, [1.5, 10, -2], [6, 2, 5], 0.2);
      L.off(root, n.valve, [-3, 7, 0.5], [3, 5, 8], 0.15);
      if (q > 0.12) L.off(root, n.wheel, [3.5, 3, 1.5], [2, 6, 1], 0.12);
      if (q > 0.16) L.off(root, n.aL, [2.5, 2, 1], [2, 1, 3], 0.3);
      if (q > 0.22) L.off(root, n.bucket, [-3.5, 3.4, 1], [4, 1, 3], 0.1);
      if (q > 0.26) L.off(root, n.bL, [-2.5, 2, 1], [2, 1, -3], 0.3);
      if (q > 0.36) L.off(root, n.aU, [2, 1.5, 0], [1, 1, 3], 0.27);
      if (q > 0.42) L.off(root, n.bU, [-2, 1.5, 0], [1, 1, -3], 0.27);
      // topples back on to its hump
      const k = clamp((q - 0.3) / 0.45, 0, 1);
      const e = k * k;
      n.hull.rotation.x = lerp(this.pitch.x, -1.25, e) + (k >= 1 ? Math.sin((q - 0.75) * 11) * 0.09 * Math.exp(-(q - 0.75) * 4) : 0);
      n.hull.position.y = lerp(1.85, 1.25, e);
      n.hull.position.z = -0.7 * e;
      n.seams.scale.setScalar(q > 0.9 ? 0.9 : 1.03);
      if (q > 0.72) L.off(root, n.hopper, [-0.8, 3, -2.2], [-2, 1, 1], 0.4);
      for (const [a, b, c, x] of [[n.tR, n.sR, n.fR, -1], [n.tL, n.sL, n.fL, 1]] as const)
        if (q > 0.45) {
          L.off(root, a, [x * 1.5, 2, 1.5], [3, 1, x * 2], 0.24);
          L.off(root, b, [x * 1.2, 2.5, 2.2], [4, 1, x], 0.24);
          L.off(root, c, [x * 1.6, 3, 3], [5, 2, x * 2], 0.05);
        }
      this.heat = 0.6 * clamp(1 - q / 1.2, 0, 1);
      this.glow.on = clamp(1.7 - q, 0, 1.6);
    }
    this.finish(dt);
  }
}

export const boiler: FoeDef = bossDef(
  { kind: 'boiler', name: 'Boiler No. 1', toughness: 84, bite: 0.18, speed: 2.4, r: 1.65, h: 3.6, mass: 80, cost: 20, overtime: 130, stuff: 'metal' },
  (f, g) => new Boiler(f, g, 'Boiler No. 1'),
  (stage, f) => new Stove(stage, f),
);
