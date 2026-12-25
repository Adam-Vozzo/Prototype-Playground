/** Everything on a floor that moves or answers back: breakables, chests, shutters, levers, steam, wind, fans, the lift. */
import * as THREE from 'three';
import { clamp, ease } from '../core/math';
import type { Friend, Game, Gate, Prop, Telegraph } from '../core/types';
import { TenantView } from '../hero/tenants';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { tileIndex } from '../look/tiles';
import { BREAKS, type Break } from './breaks';
import { part, PARTS } from './parts';
import { wheel } from './parts2';
import type { GateSpec, LiveSpec, Plan, PropSpec } from './plan';
import { decal, HUE, washing } from './shapes';

const H = HUE;
const G = 22;

/** Bits of broken things: one mesh, a fixed number of boxes, the oldest reused. They land, tumble and stay. */
class Debris {
  private static N = 200;
  readonly mesh: THREE.Mesh;
  private unit: Float32Array;
  private unor: Float32Array;
  private per: number;
  private next = 0;
  private live: { i: number; p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; s: THREE.Vector3; y: number; t: number }[] = [];
  private m = new THREE.Matrix4();
  private n3 = new THREE.Matrix3();
  private v3 = new THREE.Vector3();
  private dq = new THREE.Quaternion();
  constructor(stage: Stage) {
    const one = new Shape().box(1, 1, 1, {});
    this.per = one.pos.length / 3;
    this.unit = new Float32Array(one.pos);
    this.unor = new Float32Array(one.nor);
    const all = new Shape();
    for (let i = 0; i < Debris.N; i++) {
      for (let k = 0; k < one.pos.length; k++) all.pos.push(0), all.nor.push(one.nor[k]), all.col.push(1);
      for (const u of one.uvs) all.uvs.push(u);
      for (const d of one.dat) all.dat.push(d);
    }
    this.mesh = stage.mesh(all, 'loose');
    this.mesh.frustumCulled = false;
    for (const k of ['position', 'normal', 'color', 'dat']) (this.mesh.geometry.attributes[k] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  }
  throw(b: Break, x: number, y: number, z: number, dx: number, dz: number, ground: (x: number, z: number) => number): void {
    const l = Math.hypot(dx, dz) || 1;
    const col = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    const dat = this.mesh.geometry.attributes.dat as THREE.BufferAttribute;
    const r = Math.random;
    for (const [w, h, d, color, tile, n] of b.bits)
      for (let k = 0; k < n; k++) {
        const i = this.next;
        this.next = (this.next + 1) % Debris.N;
        this.live = this.live.filter((e) => e.i !== i);
        const f = 0.8 + r() * 0.35;
        const v = 0.85 + r() * 0.3;
        for (let j = i * this.per; j < (i + 1) * this.per; j++) {
          col.setXYZ(j, (((color >> 16) & 255) / 255) * v, (((color >> 8) & 255) / 255) * v, ((color & 255) / 255) * v);
          dat.setX(j, tileIndex(tile));
        }
        const out = 1.2 + r() * 3.2;
        const a = (r() - 0.5) * 2;
        const e = {
          i, t: 0, s: new THREE.Vector3(w * f, h, d * f), p: new THREE.Vector3(x + (r() - 0.5) * b.r, y + 0.15 + r() * b.h * 0.8, z + (r() - 0.5) * b.r),
          v: new THREE.Vector3((dx / l) * out + (-dz / l) * a * 1.6, 2 + r() * 3.4, (dz / l) * out + (dx / l) * a * 1.6),
          q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 6, r() * 3)), w: new THREE.Vector3((r() - 0.5) * 16, (r() - 0.5) * 12, (r() - 0.5) * 16), y: 0,
        };
        e.y = ground(e.p.x, e.p.z);
        this.live.push(e);
      }
    col.needsUpdate = dat.needsUpdate = true;
  }
  tick(dt: number, land: { heightAt(x: number, z: number): number; collide(p: { x: number; z: number }, r: number): void }): void {
    if (!this.live.length) return;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    this.live = this.live.filter((e) => {
      e.t += dt;
      e.v.y -= G * dt;
      e.p.addScaledVector(e.v, dt);
      const y = land.heightAt(e.p.x, e.p.z) + e.s.y / 2 + 0.01;
      let rest = false;
      if (e.p.y < y) {
        e.p.y = y;
        if (e.v.y < -2.4) {
          e.v.y *= -0.32;
          e.v.x *= 0.6;
          e.v.z *= 0.6;
          e.w.multiplyScalar(0.6);
        } else rest = true;
      }
      if (rest) {
        // lie flat
        const f = new THREE.Euler().setFromQuaternion(e.q, 'YXZ');
        e.q.setFromEuler(new THREE.Euler(0, f.y, 0));
      } else {
        const a = e.w.length();
        if (a > 0.01) e.q.premultiply(this.dq.setFromAxisAngle(this.v3.copy(e.w).divideScalar(a), a * dt));
      }
      this.m.compose(e.p, e.q, e.s);
      this.n3.getNormalMatrix(this.m);
      for (let k = 0; k < this.per; k++) {
        const j = e.i * this.per + k;
        this.v3.fromArray(this.unit, k * 3).applyMatrix4(this.m);
        pos.setXYZ(j, this.v3.x, this.v3.y, this.v3.z);
        this.v3.fromArray(this.unor, k * 3).applyMatrix3(this.n3).normalize();
        nor.setXYZ(j, this.v3.x, this.v3.y, this.v3.z);
      }
      return !rest && e.t < 4;
    });
    pos.needsUpdate = nor.needsUpdate = true;
  }
}

/** A quarter of a second of being hit: a lean away from the blow that swings back. */
class Wobble {
  private a = 0;
  private v = 0;
  private x = 0;
  private z = 1;
  hit(dx: number, dz: number, k: number): void {
    const l = Math.hypot(dx, dz) || 1;
    this.x = dx / l;
    this.z = dz / l;
    this.v = 5 * k;
  }
  tick(dt: number, o: THREE.Object3D, yaw: number): boolean {
    if (this.a === 0 && this.v === 0) return false;
    this.v += (-this.a * 420 - this.v * 13) * dt;
    this.a += this.v * dt;
    if (Math.abs(this.a) + Math.abs(this.v) * 0.05 < 0.004) this.a = this.v = 0;
    o.rotation.set(this.z * this.a, yaw, -this.x * this.a);
    return true;
  }
}

interface Mover {
  x: number;
  z: number;
  reach?: number;
  tick(dt: number, t: number, g: Game): void;
}

export class Live {
  readonly props: Prop[] = [];
  readonly gates: Gate[] = [];
  private movers: Mover[] = [];
  private debris: Debris;
  private geos = new Map<string, THREE.BufferGeometry>();
  private wobbles = new Set<{ w: Wobble; o: THREE.Object3D; yaw: number }>();
  private views: TenantView[] = [];
  private cuts: (() => void)[] = [];

  constructor(
    private stage: Stage,
    private plan: Plan,
    private root: THREE.Group,
  ) {
    this.debris = new Debris(stage);
    root.add(this.debris.mesh);
    const still = new THREE.Object3D();
    plan.props.forEach((s, i) => this.prop(s, i + 1, still));
    for (const s of plan.gates) this.gate(s);
    for (const s of plan.live) this.live(s);
  }

  /** The same model as before, sharing its geometry. */
  private mesh(id: string, make: () => Shape, kind: 'static' | 'peek' | 'loose' = 'static'): THREE.Mesh {
    const g = this.geos.get(id);
    if (g) return new THREE.Mesh(g, kind === 'peek' ? this.stage.matPeek : kind === 'static' ? this.stage.mat : this.stage.matLoose);
    const m = this.stage.mesh(make(), kind);
    this.geos.set(id, m.geometry);
    return m;
  }
  private group(x: number, y: number, z: number, yaw: number, ...kids: THREE.Object3D[]): THREE.Group {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.rotation.y = yaw;
    if (kids.length) o.add(...kids);
    this.root.add(o);
    return o;
  }

  // ─────────────── things you can hit or use ───────────────

  private prop(s: PropSpec, id: number, still: THREE.Object3D): void {
    const p: Prop = { id, kind: s.kind, x: s.x, z: s.z, r: s.r, h: s.h, hp: s.hp, stuff: s.stuff, label: s.label, used: false, solid: s.solid, tag: s.tag, object: still };
    this.props.push(p);
    if (s.tag === 'still') return;
    const b = BREAKS[s.model];
    if (b || s.kind === 'hatch') return this.breakable(p, s, b ?? HATCH);
    switch (s.kind) {
      case 'chest':
        return this.chest(p, s);
      case 'bigchest':
        return this.bigchest(p, s);
      case 'soup':
        return this.soup(p, s);
      case 'switch':
        return this.lever(p, s);
      case 'lift':
        return this.lift(p, s);
      case 'tenant':
        return this.tenant(p, s);
      case 'stall':
        return this.stall(p, s);
      case 'bench':
        p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('workbench', workbench));
        return;
      case 'mirror':
        p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('mirror', mirror));
        return;
      default:
        if (PARTS[s.model]) p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh(s.model, () => part(s.model)));
    }
  }

  private breakable(p: Prop, s: PropSpec, b: Break): void {
    const o = (p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('b:' + s.model, b.make)));
    const w = { w: new Wobble(), o, yaw: s.yaw };
    p.onHit = (_g, dx, dz) => {
      w.w.hit(dx, dz, 1);
      this.wobbles.add(w);
    };
    p.onBreak = (g, dx, dz) => {
      this.wobbles.delete(w);
      o.removeFromParent();
      p.solid = false;
      this.debris.throw(b, s.x, s.y, s.z, dx, dz, (x, z) => g.land.heightAt(x, z));
    };
  }

  private chest(p: Prop, s: PropSpec): void {
    const lid = this.mesh('chestlid', chestLid);
    lid.position.set(0, 0.52, -0.33);
    const o = (p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('chest', chestBody), lid));
    let v = 0;
    let open = false;
    p.onUse = () => {
      open = true;
      v = -13;
    };
    this.movers.push({ x: s.x, z: s.z, reach: 16, tick: (dt, t) => {
      if (!open) {
        // it can't quite keep still
        const k = Math.max(0, Math.sin(t * 1.3 + s.x) - 0.86) * 7;
        lid.rotation.x = -Math.abs(Math.sin(t * 28)) * 0.06 * k;
        o.scale.y = 1 + Math.sin(t * 28) * 0.012 * k;
        return;
      }
      if (lid.rotation.x > -2.05 || v > 0) {
        v -= 30 * dt;
        lid.rotation.x += v * dt;
        if (lid.rotation.x < -2.05) {
          lid.rotation.x = -2.05;
          v = Math.abs(v) > 3 ? -v * 0.3 : 0;
        }
      }
    } });
  }

  private bigchest(p: Prop, s: PropSpec): void {
    const door = this.mesh('hoistdoor', hoistDoor);
    const load = this.mesh('hoistload', hoistLoad);
    p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('hoist', hoistBody), door, load);
    door.position.set(0, 0.16, 0.5);
    load.position.set(0, 2.2, 0);
    load.visible = false;
    let k = -1;
    p.onUse = (g) => {
      k = 0;
      load.visible = true;
      g.impact(0.25);
    };
    this.movers.push({ x: s.x, z: s.z, tick: (dt) => {
      if (k < 0 || k > 1.4) return;
      k += dt;
      // the load arrives behind the door, then the door flies up
      const a = clamp(k / 0.22, 0, 1);
      load.position.y = 0.2 + (1 - a * a) * 1.6 + (k > 0.22 && k < 0.42 ? Math.sin(((k - 0.22) / 0.2) * Math.PI) * 0.12 : 0);
      const d = clamp((k - 0.24) / 0.3, 0, 1);
      door.scale.y = 1 - 0.88 * (1 - (1 - d) ** 3);
      door.position.y = 0.16 + (1 - door.scale.y) * 1.36;
    } });
  }

  private soup(p: Prop, s: PropSpec): void {
    const lid = this.mesh('potlid', potLid);
    lid.position.y = 1.16;
    p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('pot', pot), lid);
    let puff = 0;
    p.onUse = () => {
      lid.position.set(0.62, 0.06, 0.3);
      lid.rotation.set(0.1, 0.4, 0);
    };
    this.movers.push({ x: s.x, z: s.z, tick: (dt, t, g) => {
      puff -= dt;
      if (puff < 0 && !p.used) {
        puff = 0.5;
        g.fx.burst('steam', s.x, s.y + 1.35, s.z, { power: 0.12, n: 1 });
      }
      if (!p.used) lid.rotation.z = Math.sin(t * 21) * 0.035 * Math.max(0, Math.sin(t * 2));
    } });
  }

  /** A lever, a valve wheel or a winch, depending on the floor. */
  private lever(p: Prop, s: PropSpec): void {
    const valve = s.model === 'valve';
    const winch = s.model === 'winch';
    const arm = this.mesh(valve ? 'valvewheel' : winch ? 'crank' : 'arm', valve ? () => wheel(new Shape(), 0, 0, 0, 0.42, 0xe0a838) : winch ? crank : leverArm);
    arm.position.set(winch ? 0.42 : 0, valve ? 1.12 : winch ? 0.95 : 0.98, valve ? 0.3 : 0.16);
    const lamp = this.mesh('switchlamp', () => new Shape().ball(0.11, { color: 0xffa040, glow: 1, seg: 6, tile: 'plain' }));
    const done = this.mesh('switchdone', () => new Shape().ball(0.11, { color: 0x90f0b0, glow: 1, seg: 6, tile: 'plain' }));
    lamp.position.set(0, 1.62, 0.12);
    done.position.copy(lamp.position);
    done.visible = false;
    p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('stand:' + s.model, valve ? valveStand : winch ? winchStand : leverStand), arm, lamp, done);
    let k = 0;
    p.onUse = (g) => {
      lamp.visible = false;
      done.visible = true;
      g.impact(0.18);
      this.pulls.get(s)?.forEach((fn) => fn(g));
    };
    this.movers.push({ x: s.x, z: s.z, tick: (dt, t) => {
      lamp.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
      if (p.used && k < 1) k = Math.min(1, k + dt / (valve ? 0.7 : winch ? 8 : 0.18));
      if (valve || winch) arm.rotation.z = k * (winch ? 44 : 9);
      else arm.rotation.x = -0.75 + 1.7 * k + Math.sin(Math.min(1, k) * Math.PI) * 0.2;
    } });
  }
  /** What a lever does besides moving. */
  private pulls = new Map<PropSpec, ((g: Game) => void)[]>();
  private onPull(tag: string, room: number, fn: (g: Game) => void, which?: number): number {
    let n = 0;
    this.plan.props.forEach((s) => {
      const [a, b, c] = (s.tag ?? '').split(':');
      if (s.kind !== 'switch' || a !== tag || +b !== room || (which !== undefined && +c !== which)) return;
      n++;
      this.pulls.set(s, [...(this.pulls.get(s) ?? []), fn]);
    });
    return n;
  }

  private lift(p: Prop, s: PropSpec): void {
    const a = this.mesh('liftleaf', liftLeaf);
    const b = this.mesh('liftleaf', liftLeaf);
    p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('liftframe', liftFrame), a, b);
    const glow = this.stage.addLamp(s.x, s.y + 1.7, s.z + 1.1, 8, 0xffc27a);
    glow.halo = 0;
    glow.cone = 0;
    let k = 0;
    let ping = false;
    this.movers.push({ x: s.x, z: s.z, reach: 24, tick: (dt, _t, g) => {
      const on = !!p.label;
      if (on && !ping) {
        ping = true;
        if (g.land.floor) this.cuts.push(g.fx.pillar(s.x, s.z + 0.4, 0xffc27a));
      }
      const near = on && Math.hypot(g.hero.x - s.x, g.hero.z - s.z) < 5;
      k = ease(k, near ? 1 : on ? 0.35 : 0, 0.18, dt);
      glow.on = 0.25 + k * 0.9;
      a.position.set(-0.36 - k * 0.6, 0.12, 0.2);
      b.position.set(0.36 + k * 0.6, 0.12, 0.2);
    } });
  }

  /** Someone who lives here, stuck. They wave when you're close. */
  private tenant(p: Prop, s: PropSpec): void {
    const id = s.tag ?? 'zora';
    const v = new TenantView(this.stage, id);
    this.views.push(v);
    const o = (p.object = this.group(s.x, s.y, s.z, 0));
    o.add(v.object);
    const cage = this.mesh('cage:' + id, () => tenantSpot(id), 'peek');
    o.add(cage);
    const f = { id, name: '', state: 'cower', st: 0, mem: {}, x: 0, y: 0, z: 0, vx: 0, vz: 0, kx: 0, kz: 0, r: 0.3, h: 1.4, yaw: 0, hp: 1, hpMax: 1, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 } } as Friend;
    let shout = 1;
    p.onUse = () => {
      v.dispose();
      cage.visible = false;
    };
    this.movers.push({ x: s.x, z: s.z, tick: (dt, t, g) => {
      if (p.used) return;
      const d = Math.hypot(g.hero.x - s.x, g.hero.z - s.z);
      const want = d < 7 ? 'wave' : 'cower';
      if (f.state !== want) {
        f.state = want;
        f.st = 0;
      }
      f.st += dt;
      f.yaw = d < 7 ? Math.atan2(g.hero.x - s.x, g.hero.z - s.z) : 0;
      v.pose(f, dt, t);
      shout -= dt;
      if (shout < 0 && d < 14 && d > 3) {
        shout = 3.4;
        g.fx.number(s.x, s.y + 2.1, s.z, 'Hello?', 'info');
      }
    } });
  }

  private stall(p: Prop, s: PropSpec): void {
    const open = !!s.label;
    p.object = this.group(s.x, s.y, s.z, s.yaw, this.mesh('stall', stallBody), this.mesh(open ? 'stallgoods' : 'stallshut', open ? stallGoods : stallShut));
    const l = this.stage.addLamp(s.x, s.y + 1.7, s.z + 1.1, open ? 7 : 3.5, 0xffb868);
    l.halo = open ? 1 : 0.3;
    l.cone = 0;
  }

  // ─────────────── gates ───────────────

  private gate(s: GateSpec): void {
    const grid = this.plan.grid;
    const w = s.w;
    const up = s.style === 'shutter';
    const leaf = this.mesh(`${s.style}${w}${this.plan.floor}`, () => (up ? shutterLeaf(w, this.plan.floor) : barrierLeaf(w)), up ? 'peek' : 'loose');
    const frame = this.mesh(`${s.style}f${w}`, () => (up ? shutterFrame(w) : barrierFrame(w)), up ? 'peek' : 'static');
    this.group(s.x, s.y, s.z, 0, frame, leaf);
    const cells = (v: 0 | 1) => {
      grid.rect(s.x - w / 2, Math.floor(s.z), s.x + w / 2, Math.floor(s.z) + 1, v);
    };
    const gate: Gate = { id: s.id, x: s.x, z: s.z, shut: s.shut, set: (shut) => {
      gate.shut = shut;
      cells(shut ? 0 : 1);
      v = shut ? 2 : 0;
      moving = true;
    } };
    if (s.shut) cells(0);
    this.gates.push(gate);
    // k: 0 open, 1 shut
    let k = s.shut ? 1 : 0;
    let v = 0;
    let moving = true;
    this.movers.push({ x: s.x, z: s.z, reach: 30, tick: (dt) => {
      if (!moving) return;
      if (gate.shut) {
        v += 34 * dt;
        k += v * dt;
        if (k >= 1) {
          k = 1;
          v = Math.abs(v) > 1.4 ? -v * 0.24 : 0;
          if (!v) moving = false;
        }
      } else {
        v = Math.min(3.2, v + 5 * dt);
        k -= v * dt;
        if (k <= 0) {
          k = 0;
          v = 0;
          moving = false;
        }
      }
      if (up) {
        leaf.scale.y = 0.1 + 0.9 * k;
        leaf.position.y = 2.5 * (1 - leaf.scale.y);
      } else leaf.position.y = (k - 1) * 1.02;
      leaf.visible = up || k > 0.01;
    } });
  }
  private ownGate(room: number): Gate | undefined {
    const q = this.plan.rooms[room];
    const s = this.plan.gates.find((e) => e.own && Math.abs(e.z - (q.z0 - q.d)) < 1.5 && Math.abs(e.x - q.outX - 2) < 1.5);
    return s && this.gates.find((e) => e.id === s.id);
  }
  private release(room: number, g: Game): void {
    const e = this.ownGate(room);
    if (!e?.shut) return;
    e.set(false);
    g.bus.emit('gate', { shut: false, x: e.x, z: e.z });
  }
  /** Staff turn up out of the woodwork. */
  private staff(g: Game, room: number, kinds: Parameters<Game['spawn']>[0][]): void {
    const e = this.plan.encounters.find((q) => { const r = this.plan.rooms[room]; return q.x > r.x0 && q.x < r.x0 + r.w && q.z < r.z0 && q.z > r.z0 - r.d; });
    if (!e) return;
    const far = [...e.spots].sort((a, b) => Math.hypot(b.x - g.hero.x, b.z - g.hero.z) - Math.hypot(a.x - g.hero.x, a.z - g.hero.z));
    kinds.forEach((k, i) => g.after(0.35 + i * 0.22, () => {
      if (g.foes.filter((f) => !f.dead && f.awake).length > 13) return;
      const s = far[i % Math.min(4, far.length)];
      g.spawn(k, s.x, s.z, { awake: true });
    }));
  }

  // ─────────────── machinery ───────────────

  private live(s: LiveSpec): void {
    const room = s.room.i;
    switch (s.kind) {
      case 'fan': {
        const f = this.mesh('fan', fanBlades);
        this.group(s.x, s.y, s.z, s.yaw, this.mesh('fanhouse', fanHouse), f);
        f.position.z = 0.16;
        this.movers.push({ x: s.x, z: s.z, tick: (dt) => (f.rotation.z += dt * (s.o.v ?? 4)) });
        break;
      }
      case 'sheave': {
        const f = this.mesh('sheave', sheave);
        this.group(s.x, s.y, s.z, s.yaw, this.mesh('sheaveframe', sheaveFrame), f);
        f.position.set(0, 1.5, 0);
        this.movers.push({ x: s.x, z: s.z, tick: (dt, t) => (f.rotation.z += dt * 1.6 * (0.3 + Math.max(0, Math.sin(t * 0.35)))) });
        break;
      }
      case 'cabins':
        this.cabins(s);
        break;
      case 'line': {
        const f = this.mesh('sheets' + (s.o.pick ?? 0), () => washing(new Shape(), s.o.len ?? 6, 0, 0, s.o.pick ?? 0), 'peek');
        const o = this.group(s.x, s.y, s.z, s.yaw, f);
        this.movers.push({ x: s.x, z: s.z, tick: (_dt, t) => (o.rotation.x = Math.sin(t * 0.9 + s.x) * 0.03) });
        break;
      }
      case 'puff': {
        let k = Math.random() * 2;
        this.movers.push({ x: s.x, z: s.z, reach: 14, tick: (dt, _t, g) => {
          k -= dt;
          if (k > 0) return;
          k = (s.o.every ?? 1.6) * (0.6 + Math.random() * 0.8);
          g.fx.burst('steam', s.x, s.y, s.z, { power: s.o.power ?? 0.25, n: 2 });
        } });
        break;
      }
      case 'levers': {
        // floor 1: three levers, and staff for each one
        const n = this.onPull('lever', room, (g) => {
          got++;
          this.staff(g, room, got === 1 ? ['sweeper', 'sweeper', 'sweeper'] : got === 2 ? ['sweeper', 'sweeper', 'clerk', 'sweeper'] : ['sweeper', 'sweeper']);
          if (got < n) g.fx.number(g.hero.x, g.hero.y + 2.4, g.hero.z, `${got} of ${n}`, 'info');
          else g.after(0.5, () => this.release(room, g));
        });
        let got = 0;
        break;
      }
      case 'steam':
        this.steam(s, room);
        break;
      case 'valves': {
        const n = this.onPull('valve', room, (g) => {
          got++;
          this.staff(g, room, got === 1 ? ['sweeper', 'sweeper', 'sweeper'] : got === 2 ? ['sweeper', 'sweeper', 'sweeper', 'sweeper'] : ['sweeper', 'sweeper']);
          if (got < n) g.fx.number(g.hero.x, g.hero.y + 2.4, g.hero.z, `${got} of ${n}`, 'info');
          else g.after(0.6, () => this.release(room, g));
        });
        let got = 0;
        break;
      }
      case 'wind':
        this.wind(s, room);
        break;
      case 'winch': {
        this.onPull('winch', room, (g) => {
          this.staff(g, room, ['sweeper', 'sweeper', 'sweeper']);
          g.after(4, () => this.staff(g, room, ['sweeper', 'sweeper', 'sweeper', 'sweeper']));
          for (const k of [2, 4, 6]) g.after(k, () => g.fx.number(s.x, s.y + 2.6, s.z, `${8 - k}`, 'info'));
          g.after(8, () => this.release(room, g));
        });
        break;
      }
      default:
        this.plan.faults.push(`no machine called ${s.kind}`);
    }
  }

  /** A valve that blows across the room in a lane: a second's warning, then steam that hurts whoever is in it. */
  private steam(s: LiveSpec, room: number): void {
    const len = s.o.len ?? 10;
    const width = s.o.width ?? 1.7;
    const every = s.o.every ?? 4.2;
    const yaw = s.yaw;
    this.group(s.x, s.y, s.z, yaw, this.mesh('nozzle', nozzle));
    let off = false;
    let c = (s.o.phase ?? 0) * every;
    let tell: Telegraph | null = null;
    let tick = 0;
    this.onPull('valve', room, () => (off = true), s.o.valve ?? 0);
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    this.movers.push({ x: s.x + (dx * len) / 2, z: s.z + (dz * len) / 2, reach: 16, tick: (dt, _t, g) => {
      if (off) {
        tell?.end();
        tell = null;
        return;
      }
      c += dt;
      const k = c % every;
      const warn = every - 2.3;
      const blow = every - 1.3;
      if (k > warn && k < blow) {
        tell ??= g.fx.lane(s.x, s.z, yaw, len, width);
        tell.set((k - warn) / (blow - warn));
      } else if (tell) {
        tell.end();
        tell = null;
      }
      if (k < blow) return;
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * len;
        g.fx.burst('steam', s.x + dx * a + dz * (Math.random() - 0.5) * width, s.y + 0.4 + Math.random() * 0.7, s.z + dz * a - dx * (Math.random() - 0.5) * width, { dx, dz, power: 0.7, n: 2 });
      }
      tick -= dt;
      if (tick > 0) return;
      tick = 0.4;
      if (g.heroInLane(s.x, s.z, yaw, len, width)) g.hurtHero(0.08, null, dx, dz, { push: 5, status: 'damp' });
      for (const f of [...g.foes]) {
        if (f.dead || f.away) continue;
        const a = (f.x - s.x) * dx + (f.z - s.z) * dz;
        if (a > 0 && a < len && Math.abs((f.x - s.x) * dz - (f.z - s.z) * dx) < width / 2 + f.r) g.hurtFoe(f, g.base() * 0.5, dx, dz, { via: 'device', push: 5, status: 'damp' });
      }
    } });
  }

  /** Gusts across a bridge: a warning you can see on the ground, then a shove. Anything tall gives shelter. */
  private wind(s: LiveSpec, room: number): void {
    const q = this.plan.rooms[room];
    const dir = s.o.dir ?? 1;
    const every = 5.6;
    let c = 0;
    let tell: Telegraph[] = [];
    const sock = this.mesh('sock', windsock);
    sock.position.y = 3;
    this.group(s.x, s.y, s.z, 0, this.mesh('sockpole', () => new Shape().cyl(0.05, 0.07, 3.1, { base: true, color: 0x8c90a4, sides: 5 })), sock);
    this.movers.push({ x: q.x0 + q.w / 2, z: q.z0 - q.d / 2, reach: 20, tick: (dt, t, g) => {
      c += dt;
      const k = c % every;
      const blow = every - 1.5;
      const force = k > blow ? Math.sin(((k - blow) / 1.5) * Math.PI) : 0;
      const warn = k > blow - 1.1 && k <= blow;
      sock.rotation.y = dir > 0 ? 0 : Math.PI;
      sock.rotation.z = -1.2 + (force || (warn ? 0.35 : 0)) * 1.2 + Math.sin(t * 9) * 0.06;
      const inside = (x: number, z: number) => x > q.x0 && x < q.x0 + q.w && z < q.z0 && z > q.z0 - q.d;
      if (warn && inside(g.hero.x, g.hero.z) && !tell.length) {
        const yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        for (let v = 2; v < q.d - 1; v += 4) tell.push(g.fx.lane(dir > 0 ? q.x0 : q.x0 + q.w, q.z0 - v, yaw, q.w, 0.5, 0xb8d0f0));
      }
      for (const e of tell) e.set(clamp((k - blow + 1.1) / 1.1, 0, 1));
      if (!warn && tell.length) {
        for (const e of tell) e.end();
        tell = [];
      }
      if (!force) return;
      const shove = (b: { x: number; z: number; kx: number }, m: number) => {
        // sheltered if something tall is just upwind
        if (!inside(b.x, b.z) || this.plan.grid.ray(b.x, b.z, -dir, 0, 3.5, true) < 3.4 && inside(b.x - dir * 3.4, b.z)) return;
        b.kx += dir * m * force * dt;
      };
      shove(g.hero, 34);
      for (const f of g.foes) if (!f.dead) shove(f, 26);
      if (Math.random() < 0.7) g.fx.burst('dust', dir > 0 ? q.x0 + Math.random() * q.w * 0.6 : q.x0 + q.w * (0.4 + Math.random() * 0.6), s.y + 0.3 + Math.random(), q.z0 - Math.random() * q.d, { dx: dir, dz: 0, power: 1, n: 2, color: 0xdce6f4 });
    } });
  }

  /** The lift the block is named after: open cabins that never stop, up one side and down the other. */
  private cabins(s: LiveSpec): void {
    const pitch = 3.1;
    const n = 4;
    const height = pitch * n;
    const box = this.group(s.x, s.y, s.z, s.yaw);
    const list: { o: THREE.Object3D; up: boolean; k: number }[] = [];
    for (const up of [true, false])
      for (let i = 0; i < n; i++) {
        const o = this.mesh('cabin' + ((i * 2 + (up ? 0 : 1)) % 4), () => cabin((i * 2 + (up ? 0 : 1)) % 4));
        o.position.x = up ? -1.2 : 1.2;
        box.add(o);
        list.push({ o, up, k: (i + (up ? 0 : 0.5)) * pitch });
      }
    const la = stageLamp(this.stage, s.x - 1.2, s.z + 0.6);
    const lb = stageLamp(this.stage, s.x + 1.2, s.z + 0.6);
    this.movers.push({ x: s.x, z: s.z, reach: 26, tick: (dt) => {
      for (const c of list) {
        c.k = (c.k + (c.up ? dt * 0.42 : height - dt * 0.42)) % height;
        const y = c.k - 5.4;
        c.o.position.y = y;
        // hidden once they're above the lintel or gone below the floor
        c.o.visible = y < 3.1;
        const l = c.up ? la : lb;
        if (y > -1.4 && y < 1.8) {
          l.y = s.y + y + 1.9;
          l.on = 1;
        }
      }
    } });
  }

  // ─────────────── every frame ───────────────

  update(dt: number, t: number, g: Game): void {
    const h = g.hero;
    for (const m of this.movers) {
      const r = m.reach ?? 18;
      if (Math.abs(m.x - h.x) < r && Math.abs(m.z - h.z) < r + 4) m.tick(dt, t, g);
    }
    for (const w of this.wobbles) if (!w.w.tick(dt, w.o, w.yaw)) this.wobbles.delete(w);
    this.debris.tick(dt, g.land);
  }
  dispose(): void {
    for (const c of this.cuts) c();
    for (const v of this.views) v.dispose();
    for (const g of this.geos.values()) g.dispose();
    this.debris.mesh.geometry.dispose();
    this.movers = [];
  }
}
const stageLamp = (stage: Stage, x: number, z: number) => {
  const l = stage.addLamp(x, 1.8, z, 6.5, 0xffb868);
  l.halo = 0.9;
  l.cone = 0;
  return l;
};

// ─────────────── models ───────────────

const HATCH: Break = {
  r: 0.55, h: 1.5, hp: 3, stuff: 'wood', floors: [],
  bits: [[0.9, 0.06, 0.2, 0xb48a58, 'plank', 6], [0.4, 0.05, 0.16, 0x8a6844, 'plank', 4]],
  // boards across a doorway, with light coming through the gaps
  make: () => {
    const s = new Shape().box(1, 1.5, 0.1, { at: [0, 0.75, -0.12], color: 0xffb860, tile: 'plain', glow: 0.75 });
    [[0.22, 0.06, 0xa87c50], [0.6, -0.08, 0xc09664], [0.98, 0.05, 0x9c744a], [1.34, -0.03, 0xb48a58]].forEach(([y, a, c]) => s.box(1.16, 0.25, 0.09, { at: [0, y, 0], rot: [0, 0, a], color: c, tile: 'plank' }));
    return s.box(0.14, 1.5, 0.12, { at: [0.3, 0.75, 0.08], rot: [0, 0, 0.5], color: 0xc89c68, tile: 'plank' });
  },
};
/** A squat strongbox on feet, with one oversized catch. */
const chestBody = () => {
  const s = new Shape().box(1.02, 0.44, 0.68, { at: [0, 0.3, 0], color: 0x4c6c84, top: 0x7098b0, tile: 'enamel' });
  s.box(0.94, 0.04, 0.6, { at: [0, 0.51, 0], color: 0xffc878, glow: 0.7, tile: 'plain' });
  for (const x of [-0.42, 0.42]) s.box(0.16, 0.5, 0.74, { at: [x, 0.3, 0], color: 0xc8a050, top: 0xe8c470, tile: 'steel' });
  for (const x of [-0.4, 0.4]) for (const z of [-0.24, 0.24]) s.ball(0.09, { at: [x, 0.06, z], color: H.dark, seg: 5 });
  return s.box(0.3, 0.2, 0.08, { at: [0, 0.38, 0.36], color: 0xe8c470, tile: 'chrome' });
};
const chestLid = () => {
  const s = new Shape().box(1.02, 0.2, 0.68, { at: [0, 0.1, 0.33], color: 0x6c94ac, top: 0x9cc0d0, tile: 'enamel' });
  for (const x of [-0.42, 0.42]) s.box(0.16, 0.24, 0.74, { at: [x, 0.12, 0.33], color: 0xd8b060, top: 0xf0d080, tile: 'steel' });
  s.box(0.24, 0.3, 0.1, { at: [0, 0.02, 0.71], color: 0xf0d080, tile: 'chrome' }).ball(0.07, { at: [0, -0.06, 0.78], color: 0xffb040, glow: 0.9, seg: 6 });
  return s.torus(0.12, 0.03, { at: [0, 0.27, 0.33], color: 0xd8b060, seg: 7, sides: 4 });
};
/** A parcel hoist: a little lift for things, with a roller door. */
const hoistBody = () => {
  const s = new Shape().box(1.9, 0.18, 1.1, { at: [0, 0.09, 0], color: 0x6a5c5c, tile: 'plate' });
  s.box(1.8, 2, 0.12, { at: [0, 1.1, -0.45], color: 0x5c4838, tile: 'plank' });
  for (const x of [-0.84, 0.84]) s.box(0.2, 1.9, 1, { at: [x, 1.1, 0], color: 0x8c4c44, top: 0xb86a58, tile: 'enamel' });
  s.box(2, 0.46, 1.12, { at: [0, 2.05, 0], color: 0xa85c4c, top: 0xd88a70, tile: 'enamel' });
  s.box(1.5, 0.26, 0.04, { at: [0, 2.05, 0.58], color: 0xffd9a0, glow: 0.95, tile: 'plain' });
  decal(s, 0, 2.05, 0.61, 0.24, 0.24, 'arrow', 0xffffff, 0.6);
  for (const x of [-0.55, 0.55]) s.box(0.3, 0.06, 0.02, { at: [x, 2.05, 0.61], color: 0x5c3430 });
  s.box(1.5, 0.1, 0.2, { at: [0, 0.2, 0.5], color: 0xd8a838, tile: 'hazard' });
  return s.torus(0.2, 0.045, { at: [0, 2.44, 0], color: 0xe0b060, seg: 8, sides: 4 });
};
const hoistDoor = () => new Shape().box(1.48, 1.52, 0.08, { at: [0, 0.78, 0], color: 0x8c7c74, top: 0xc0b0a0, tile: 'corrugated', uv: 1 }).box(1.48, 0.1, 0.14, { at: [0, 0.08, 0.02], color: 0xe8c470, tile: 'steel' }).box(0.3, 0.08, 0.08, { at: [0, 0.3, 0.08], color: 0xf0d080 });
const hoistLoad = () => new Shape().box(1.1, 0.7, 0.6, { at: [0, 0.36, -0.05], color: 0xb08c5c, top: 0xe0bc84, tile: 'cardboard' }).box(1.12, 0.72, 0.1, { at: [0, 0.36, -0.05], color: 0xffd078, glow: 0.7, tile: 'plain' }).box(0.6, 0.36, 0.44, { at: [0.12, 0.9, -0.05], rot: [0, 0.4, 0], color: 0xc89c68, tile: 'cardboard' });

const pot = () => {
  const s = new Shape().box(0.96, 0.4, 0.8, { at: [0, 0.2, 0], color: 0x7c6458, top: 0xa88c78, tile: 'tilefloor' }).box(0.5, 0.18, 0.05, { at: [0, 0.2, 0.41], color: 0xff9a48, glow: 0.9, tile: 'ember' });
  s.cyl(0.42, 0.38, 0.66, { at: [0, 0.4, 0], base: true, color: 0xb86048, top: 0xe08868, tile: 'enamel', sides: 10 }).cyl(0.45, 0.45, 0.08, { at: [0, 1.02, 0], base: true, color: 0xf0e0c0, sides: 10 });
  for (const x of [-0.47, 0.47]) s.torus(0.1, 0.03, { at: [x, 0.84, 0], color: 0x50404a, seg: 6, sides: 4 });
  s.cyl(0.37, 0.37, 0.02, { at: [0, 1.1, 0], color: 0xffa850, glow: 0.7, tile: 'plain', sides: 10 });
  return decal(s, 0, 0.72, 0.41, 0.4, 0.4, 'poster', 0xffffff, 0.35);
};
const potLid = () => new Shape().cone(0.44, 0.16, { base: true, color: 0xc87058, top: 0xf0a080, tile: 'enamel', sides: 10 }).ball(0.07, { at: [0, 0.19, 0], color: 0xf0e0c0, seg: 6 });

const leverStand = () => {
  const s = new Shape().box(0.62, 0.12, 0.5, { at: [0, 0.06, 0], color: 0x504858, tile: 'plate' }).box(0.44, 1.2, 0.3, { at: [0, 0.7, -0.04], color: 0xa88c3c, top: 0xf0c860, tile: 'enamel' });
  s.box(0.5, 0.3, 0.34, { at: [0, 1.42, -0.04], color: 0xe8dcc0, top: 0xfff4dc, tile: 'enamel' }).box(0.12, 0.5, 0.03, { at: [0, 0.98, 0.12], color: 0x302a34 });
  return decal(s, 0, 0.4, 0.13, 0.36, 0.24, 'hazard', 0xffffff);
};
const leverArm = () => new Shape().bar([0, 0, 0], [0, 0.08, 0.62], 0.075, { color: 0xd8d4dc, tile: 'chrome' }).ball(0.12, { at: [0, 0.09, 0.66], color: 0xd84838, glow: 0.25, seg: 6 });
const valveStand = () => {
  const s = new Shape().cyl(0.34, 0.4, 0.14, { base: true, color: 0x5c4c48, sides: 9, tile: 'plate' }).cyl(0.17, 0.2, 1.1, { base: true, color: 0x9a5c48, top: 0xc88464, sides: 8, tile: 'pipe' });
  s.cyl(0.26, 0.26, 0.1, { at: [0, 0.7, 0], color: 0xd8a838, sides: 8 }).ball(0.24, { at: [0, 1.12, 0], color: 0xb06c50, seg: 7 }).bar([0, 1.12, 0], [0, 1.12, 0.3], 0.06, { color: 0xc8b89c });
  return s.cyl(0.06, 0.06, 0.3, { at: [0, 1.42, 0], color: 0xc8b89c, sides: 6 });
};
const winchStand = () => {
  const s = new Shape().box(1, 0.12, 0.7, { at: [0, 0.06, 0], color: 0x545468, tile: 'plate' });
  for (const x of [-0.34, 0.34]) s.box(0.1, 1.1, 0.4, { at: [x, 0.6, 0], color: 0xa88c3c, top: 0xf0c860, tile: 'enamel' });
  return s.cyl(0.26, 0.26, 0.56, { at: [0, 0.95, 0], rot: [0, 0, Math.PI / 2], color: 0x8c7c70, top: 0xc0b0a0, sides: 9, tile: 'cable' }).box(0.5, 0.24, 0.24, { at: [0, 1.5, 0], color: 0xe8dcc0 });
};
const crank = () => new Shape().bar([0, 0, 0], [0, 0.42, 0], 0.075, { color: 0xd8d4dc, tile: 'chrome' }).bar([0, 0.42, 0], [0.3, 0.42, 0], 0.09, { color: 0xd84838, glow: 0.2 });

const liftFrame = () => {
  const s = new Shape().box(2.3, 0.12, 1.2, { at: [0, 0.06, 0.1], color: 0x6a5c5c, tile: 'plate' });
  s.box(1.7, 2.3, 0.1, { at: [0, 1.25, -0.42], color: 0xc89058, top: 0xf0c080, tile: 'plank', glow: 0.35 });
  s.box(0.5, 0.6, 0.02, { at: [0, 1.6, -0.36], color: 0xa8c0cc, tile: 'glass', glow: 0.3 });
  for (const x of [-1, 1]) s.box(0.34, 2.5, 0.8, { at: [x, 1.25, -0.06], color: 0x7c5444, top: 0xa87c5c, tile: 'plank' });
  s.box(2.34, 0.5, 0.86, { at: [0, 2.66, -0.06], color: 0x8c6048, top: 0xc89468, tile: 'plank' });
  s.box(1.3, 0.28, 0.04, { at: [0, 2.66, 0.38], color: 0x2c2430, tile: 'plain' });
  for (let i = -3; i <= 3; i++) s.box(0.1, 0.12, 0.02, { at: [i * 0.17, 2.66, 0.41], color: i === 1 ? 0xffb050 : 0x6c5444, glow: i === 1 ? 1 : 0.2 });
  return s.box(0.16, 0.34, 0.04, { at: [1, 1.2, 0.36], color: 0xe0c080, tile: 'chrome' }).ball(0.05, { at: [1, 1.26, 0.39], color: 0xffc060, glow: 1, seg: 5 });
};
const liftLeaf = () => new Shape().box(0.72, 2.24, 0.08, { at: [0, 1.12, 0], color: 0x9c8468, top: 0xd0b890, tile: 'steel' }).box(0.3, 1, 0.02, { at: [0, 1.4, 0.05], color: 0xffd8a0, glow: 0.55, tile: 'cage' }).box(0.6, 0.1, 0.03, { at: [0, 0.5, 0.05], color: 0xe8c880 });

const cabin = (load = 0) => {
  // open at the front, one bulb, a rail, worn boards
  const s = new Shape().box(1.9, 0.16, 1.5, { at: [0, 0, 0], color: 0x8c5c3c, top: 0xc08c5c, tile: 'plank' });
  s.box(1.9, 2.3, 0.1, { at: [0, 1.2, -0.7], color: 0xb0784c, top: 0xe0a870, tile: 'plank' });
  for (const x of [-0.92, 0.92]) s.box(0.08, 2.3, 1.45, { at: [x, 1.2, 0], color: 0x9c6844, top: 0xc89060, tile: 'plank' });
  s.box(1.9, 0.14, 1.5, { at: [0, 2.4, 0], color: 0x6c4834, tile: 'plank' }).box(1.96, 0.24, 0.08, { at: [0, 2.4, 0.74], color: 0xd8a860, top: 0xf0c880, tile: 'steel' });
  s.box(1.96, 0.14, 0.08, { at: [0, 0.02, 0.76], color: 0xe0b840, tile: 'hazard' });
  s.bar([-0.8, 1, -0.6], [0.8, 1, -0.6], 0.04, { color: 0xe8c880, tile: 'chrome' }).ball(0.12, { at: [0, 2.2, 0.2], color: 0xffe0a8, glow: 1, seg: 6 });
  // whatever got on and never got off
  if (load === 1) s.cyl(0.24, 0.18, 0.34, { at: [0.4, 0.08, -0.1], base: true, color: H.brick, sides: 8 }).lump(0.42, { at: [0.4, 0.78, -0.1], color: H.leaf, top: 0xa8c070, tile: 'leaf', bend: 0.1 });
  if (load === 2) s.box(0.7, 0.5, 0.5, { at: [-0.3, 0.33, -0.2], color: 0xb08c5c, top: 0xe0bc84, tile: 'cardboard' }).box(0.44, 0.34, 0.36, { at: [-0.24, 0.75, -0.2], rot: [0, 0.4, 0], color: 0xc89c68, tile: 'cardboard' });
  if (load === 3) s.box(0.5, 0.07, 0.46, { at: [0.2, 0.5, -0.1], color: 0xc89058, tile: 'plank' }).box(0.5, 0.6, 0.07, { at: [0.2, 0.82, -0.32], color: 0xa87444, tile: 'plank' }).box(0.06, 0.42, 0.06, { at: [0, 0.28, 0.08], color: 0x8c5c3c }).box(0.06, 0.42, 0.06, { at: [0.4, 0.28, 0.08], color: 0x8c5c3c });
  return decal(s, 0.3, 1.55, -0.64, 0.5, 0.5, 'notice', 0xffffff, 0.2);
};

const shutterFrame = (w: number) => {
  const s = new Shape().box(w + 0.5, 0.46, 0.5, { at: [0, 2.72, 0], color: 0x6c6474, top: 0xa09aa4, tile: 'steel' });
  for (const x of [-1, 1]) s.box(0.2, 2.6, 0.34, { at: [x * (w / 2 + 0.02), 1.3, 0], color: 0x5c5464, top: 0x8c8492, tile: 'steel' });
  return s.box(w * 0.5, 0.12, 0.03, { at: [0, 2.72, 0.27], color: 0xffb060, glow: 0.9, tile: 'plain' });
};
const shutterLeaf = (w: number, floor: number) => {
  const s = new Shape();
  const c = floor === 2 ? 0x9c6c50 : floor === 3 ? 0x7c88a4 : 0x8c9cac;
  s.box(w - 0.1, 2.44, 0.12, { at: [0, 1.28, 0], color: c, top: 0xc8ccd0, tile: 'corrugated', uv: 0.8 });
  return s.box(w - 0.08, 0.24, 0.2, { at: [0, 0.14, 0.02], color: 0xffffff, tile: 'hazard', uv: 1 });
};
const barrierFrame = (w: number) => new Shape().box(w, 0.05, 0.36, { at: [0, 0.005, 0], color: 0x504858, tile: 'plate' });
const barrierLeaf = (w: number) => {
  const s = new Shape().box(w - 0.06, 0.2, 0.18, { at: [0, 0.88, 0], color: 0xffffff, tile: 'hazard', uv: 1 }).box(w - 0.06, 0.1, 0.14, { at: [0, 0.14, 0], color: 0x8c8490, tile: 'steel' });
  for (let x = -w / 2 + 0.3; x < w / 2; x += 0.42) s.box(0.08, 0.9, 0.08, { at: [x, 0.45, 0], color: 0xa8a0a8, tile: 'chrome' });
  return s;
};

const fanHouse = () => new Shape().torus(0.92, 0.12, { color: 0x7c6c64, seg: 14, sides: 4 }).cyl(0.86, 0.86, 0.04, { at: [0, 0, -0.04], rot: [Math.PI / 2, 0, 0], color: 0xff9048, glow: 0.55, sides: 14, tile: 'plain' });
const fanBlades = () => {
  const s = new Shape().cyl(0.16, 0.16, 0.2, { rot: [Math.PI / 2, 0, 0], color: 0x3c343c, sides: 8 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    s.box(0.3, 0.72, 0.04, { at: [Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0], rot: [0.3, 0, -a], color: 0x3c343c, tile: 'steel' });
  }
  return s;
};
const sheaveFrame = () => {
  const s = new Shape().box(3.2, 0.3, 1.2, { at: [0, 0.15, 0], color: 0x5c5468, tile: 'plate' });
  for (const z of [-0.36, 0.36]) s.box(0.26, 1.5, 0.16, { at: [0, 0.85, z], color: 0xb8903c, top: 0xf0c860, tile: 'enamel' });
  return s.box(0.8, 0.8, 0.8, { at: [1.3, 0.7, 0], color: 0x4c6c84, top: 0x7ca0b4, tile: 'enamel' });
};
const sheave = () => {
  const s = new Shape().torus(1.1, 0.13, { color: 0xb84c40, seg: 16, sides: 5 }).cyl(0.2, 0.2, 0.5, { rot: [Math.PI / 2, 0, 0], color: 0x504858, sides: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    s.bar([0, 0, 0], [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0], 0.07, { color: 0xd86c58, tile: 'enamel' });
  }
  return s;
};
const nozzle = () => new Shape().cyl(0.28, 0.34, 0.5, { at: [0, 0.6, -0.1], rot: [Math.PI / 2, 0, 0], color: 0x9a5c48, sides: 9, tile: 'pipe' }).torus(0.3, 0.07, { at: [0, 0.6, 0.18], color: 0xe0a838, seg: 9, sides: 4 }).cyl(0.22, 0.22, 0.02, { at: [0, 0.6, 0.16], rot: [Math.PI / 2, 0, 0], color: 0x281c20, sides: 9 }).box(0.5, 0.36, 0.4, { at: [0, 0.18, -0.1], color: 0x5c4c48, tile: 'brick' });
const windsock = () => {
  const s = new Shape();
  for (let i = 0; i < 4; i++) s.cyl(0.24 - i * 0.045, 0.2 - i * 0.045, 0.4, { at: [0.25 + i * 0.4, 0, 0], rot: [0, 0, Math.PI / 2], color: i % 2 ? 0xe8e0d4 : 0xc85048, sides: 7, open: true, tile: 'canvas' });
  return s;
};

const workbench = () => {
  const s = new Shape().box(2.2, 0.12, 0.9, { at: [0, 0.9, 0], color: 0x9c7450, top: 0xd0a878, tile: 'plank' });
  for (const x of [-0.95, 0.95]) s.box(0.14, 0.86, 0.8, { at: [x, 0.43, 0], color: 0x6c5040, tile: 'plank' });
  s.box(1.8, 0.4, 0.7, { at: [0, 0.4, -0.04], color: 0x5c7488, top: 0x7c98ac, tile: 'enamel' }).box(2.2, 0.9, 0.08, { at: [0, 1.42, -0.42], color: 0x7c6050, top: 0xa88468, tile: 'plank' });
  s.box(0.34, 0.2, 0.26, { at: [-0.75, 1.06, 0.1], color: 0xb04c40, tile: 'steel' }).box(0.12, 0.3, 0.12, { at: [-0.75, 1.14, 0.22], color: 0xc8c4cc }).cyl(0.16, 0.2, 0.05, { at: [0.8, 0.98, 0], color: 0x3c343c, sides: 8 });
  s.bar([0.8, 1, 0], [0.62, 1.5, 0], 0.035, { color: 0x8c8490 }).bar([0.62, 1.5, 0], [0.3, 1.62, 0.16], 0.035, { color: 0x8c8490 }).cone(0.2, 0.2, { at: [0.26, 1.6, 0.18], rot: [0.3, 0, -0.4], color: 0x70a088, sides: 8 }).ball(0.09, { at: [0.24, 1.5, 0.2], color: 0xffe0a0, glow: 1, seg: 5 });
  [[-0.8, 0.4], [-0.5, 0.5], [-0.2, 0.34], [0.1, 0.46]].forEach(([x, h], i) => s.box(0.08, h, 0.05, { at: [x, 1.5, -0.36], color: [0xd0b060, 0xc8c4cc, 0x9c5c48, 0xc8c4cc][i], tile: 'steel' }));
  return s.box(0.3, 0.14, 0.2, { at: [0.1, 1.02, 0.14], rot: [0, 0.4, 0], color: 0xd8a838 }).box(0.24, 0.04, 0.32, { at: [-0.2, 0.98, 0.16], rot: [0, -0.3, 0], color: 0xf0e8d4, tile: 'notice' });
};
const mirror = () => {
  const s = new Shape().box(1.1, 2.1, 0.1, { at: [0, 1.2, 0], rot: [-0.12, 0, 0], color: 0x9c7450, top: 0xd8b080, tile: 'plank' }).box(0.86, 1.8, 0.03, { at: [0, 1.22, 0.06], rot: [-0.12, 0, 0], color: 0xa8c4d4, top: 0xe8f0f0, tile: 'glass', uv: 0, glow: 0.35 });
  return s.box(1.2, 0.1, 0.5, { at: [0, 0.06, 0], color: 0x7c5c44, tile: 'plank' }).ball(0.08, { at: [0, 2.3, -0.12], color: 0xe8c880, seg: 5 });
};
const stallBody = () => {
  const s = new Shape().box(3, 0.95, 1, { at: [0, 0.48, 0], color: 0x7c5470, top: 0xa87c94, tile: 'plank' }).box(3.2, 0.1, 1.2, { at: [0, 0.98, 0.04], color: 0xb89070, top: 0xe0bc94, tile: 'plank' });
  for (const x of [-1.5, 1.5]) s.box(0.12, 2.4, 0.12, { at: [x, 1.2, -0.4], color: 0x6c4c40 });
  s.box(3.1, 1.4, 0.1, { at: [0, 1.7, -0.46], color: 0x5c4458, top: 0x84647c, tile: 'plank' });
  for (let i = 0; i < 8; i++) s.box(0.4, 0.06, 1.1, { at: [-1.4 + i * 0.4, 2.4, 0.06], rot: [0.32, 0, 0], color: i % 2 ? 0xe8d8b8 : 0xb05c68, tile: 'canvas' });
  return s;
};
const stallGoods = () => {
  const s = new Shape();
  const c = [0xd8a840, 0x7c9cb4, 0xb86878, 0x8cac68, 0xe0d0b0, 0x9c84b4];
  for (let i = 0; i < 11; i++) s.box(0.16 + (i % 3) * 0.05, 0.16 + ((i * 5) % 4) * 0.08, 0.2, { at: [-1.35 + i * 0.27, 1.12 + (((i * 5) % 4) * 0.08) / 2, 0.1 + (i % 2) * 0.24], rot: [0, i * 0.7, 0], color: c[i % 6], tile: 'enamel' });
  for (let i = 0; i < 6; i++) s.box(0.28, 0.34, 0.12, { at: [-1.2 + i * 0.48, 1.8, -0.36], color: c[(i + 2) % 6], tile: 'knit' });
  return s.box(3, 0.05, 0.05, { at: [0, 2.02, -0.34], color: 0xe8c880 }).ball(0.13, { at: [0, 2.12, 0.3], color: 0xffd8a0, glow: 1, seg: 6 });
};
const stallShut = () => new Shape().box(2.9, 1.24, 0.08, { at: [0, 1.62, 0.5], color: 0x8c7c84, top: 0xb8a8a8, tile: 'corrugated', uv: 0.8 }).box(0.7, 0.44, 0.04, { at: [0.2, 1.6, 0.57], rot: [0, 0, 0.06], color: 0xffffff, tile: 'notice', uv: 0 });

/** What each lost tenant is stuck in. Low enough at the front to see them over it. */
const tenantSpot = (id: string) => {
  const s = new Shape();
  if (id === 'zora') {
    s.box(1.7, 0.14, 1.3, { at: [0, -0.05, 0], color: 0x8c5c3c, tile: 'plank' }).box(1.7, 2.1, 0.1, { at: [0, 1.05, -0.6], color: 0xc08c58, top: 0xf0c080, tile: 'plank', glow: 0.25 });
    for (const x of [-0.82, 0.82]) s.box(0.08, 1.9, 1.2, { at: [x, 0.95, 0], color: 0x9c6844, top: 0xc89060, tile: 'plank' });
    s.box(1.7, 0.5, 0.06, { at: [0, 0.25, 0.62], color: 0xe0b840, tile: 'cage' });
    return s.ball(0.1, { at: [0, 2, -0.3], color: 0xffe0a8, glow: 1, seg: 6 });
  }
  if (id === 'anton') {
    for (const x of [-0.8, 0.8]) s.bar([x, 0, -0.4], [x, 1.7, -0.4], 0.12, { color: 0xa8604c, tile: 'pipe' });
    s.bar([-0.8, 1.7, -0.4], [0.8, 1.7, -0.4], 0.12, { color: 0xc8b48c, tile: 'canvas' }).bar([-0.9, 0.3, 0.45], [0.9, 0.42, 0.45], 0.1, { color: 0xb87058, tile: 'pipe' });
    return wheel(s, 0, 1.7, -0.24, 0.26);
  }
  s.box(1.5, 0.3, 1, { at: [0, 0.02, -0.1], color: 0x8a7258, tile: 'plank' }).box(1.7, 1.3, 0.1, { at: [0, 0.8, -0.6], color: 0x9c8068, tile: 'plank' });
  s.box(1.9, 0.1, 1.1, { at: [0, 1.7, -0.5], rot: [0.2, 0, 0], color: 0xb8c4d8, tile: 'snow' });
  for (const x of [-0.6, 0, 0.6]) s.lump(0.1, { at: [x, 0.42, 0.4], color: 0xb8b8c8, tile: 'feather' }).ball(0.06, { at: [x + 0.05, 0.54, 0.44], color: 0x8c90a8, seg: 5 });
  return s;
};

/** For the lineup. */
export const GALLERY: Record<string, () => Shape> = {
  chest: () => chestBody().add(chestLid(), { at: [0, 0.52, -0.33] }), hoist: () => hoistBody().add(hoistDoor(), { at: [0, 0.16, 0.5] }), pot: () => pot().add(potLid(), { at: [0, 1.16, 0] }),
  lever: () => leverStand().add(leverArm(), { at: [0, 0.98, 0.16] }), valve: () => valveStand().add(wheel(new Shape(), 0, 0, 0, 0.42, 0xe0a838), { at: [0, 1.12, 0.3] }), winch: () => winchStand().add(crank(), { at: [0.42, 0.95, 0.16] }),
  lift: () => liftFrame().add(liftLeaf(), { at: [-0.36, 0.12, 0.2] }).add(liftLeaf(), { at: [0.36, 0.12, 0.2] }), cabin: () => cabin(1), shutter: () => shutterFrame(4).add(shutterLeaf(4, 1)), barrier: () => barrierLeaf(4),
  workbench, mirror, stall: () => stallBody().add(stallGoods()), stallshut: () => stallBody().add(stallShut()), sheave: () => sheaveFrame().add(sheave(), { at: [0, 1.5, 0] }), fan: () => fanHouse().add(fanBlades(), { at: [0, 0, 0.16] }), nozzle, hatch: () => HATCH.make(),
  zoraspot: () => tenantSpot('zora'), antonspot: () => tenantSpot('anton'), pimspot: () => tenantSpot('pim'),
};
