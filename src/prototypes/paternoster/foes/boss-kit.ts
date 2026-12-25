/**
 * What the three bosses share. Attacks are generators: `yield` waits one step and hands back dt, so a fight reads top to
 * bottom like a shot list. Everything an attack puts in the world (marks on the floor, falling things, rings of sound,
 * staff) is owned by the Mind, which clears it when the attack is cut short, the boss dies or the floor changes.
 */
import * as THREE from 'three';
import { clamp, dist, Spring, wrapAngle, yawOf } from '../core/math';
import type { Foe, FoeDef, FoeKind, FoeView, Game, Spot, Status, Telegraph } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import type { Rig } from '../look/rig';
import type { Lamp, Stage } from '../look/stage';

export type Act = Generator<void, void, number>;

interface Fall {
  x: number;
  z: number;
  r: number;
  t: number;
  time: number;
  from: V3 | null;
  apex: number;
  spin: number;
  floor: number;
  tele: Telegraph;
  object: THREE.Object3D | null;
  bite: number;
  push: number;
  status?: Status;
  then?: (x: number, z: number) => void;
}
interface Wave {
  x: number;
  z: number;
  r: number;
  end: number;
  speed: number;
  bite: number;
  hit: boolean;
  mesh: THREE.Mesh;
}
export interface Room {
  x: number;
  z: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const minds = new WeakMap<Foe, Mind>();
export const mindOf = <M extends Mind>(f: Foe): M | undefined => minds.get(f) as M | undefined;

export abstract class Mind {
  phase = 1;
  /** Seconds left of the opening: it can't act and takes the most damage. */
  open = 0;
  /** Entrances and changes of phase: almost nothing gets through. */
  busy = true;
  /** Damage multipliers: ordinarily, in an opening. */
  protected hard = 0.27;
  protected soft = 0.9;
  readonly room: Room;
  readonly adds: Foe[] = [];
  protected act: Act | null = null;
  private marks = new Set<Telegraph>();
  private falls: Fall[] = [];
  private waves: Wave[] = [];
  private said = new Set<string>();

  constructor(
    readonly f: Foe,
    readonly g: Game,
    readonly who: string,
  ) {
    const c = f.enc ?? f;
    // the last bit of floor each way, on most lines out from the middle: ignores furniture and the doorways
    const way = (dx: number, dz: number) => {
      const ends: number[] = [];
      for (let o = -7; o <= 7; o++) {
        let last = 3;
        for (let q = 0.5; q < 13; q++) if (this.open_(c.x + dx * q + dz * o, c.z + dz * q + dx * o)) last = q + 0.5;
        ends.push(last);
      }
      return ends.sort((a, b) => a - b)[7];
    };
    this.room = { x: c.x, z: c.z, x0: c.x - way(-1, 0), x1: c.x + way(1, 0), z0: c.z - way(0, -1), z1: c.z + way(0, 1) };
    f.mem.phase = 1;
  }

  protected abstract intro(): Act;
  /** The next attack, chosen when the last one is over. */
  protected abstract pick(): Act;
  protected abstract change(phase: number): Act;
  protected tick(_dt: number): void {}
  /** Bursts and thumps to go with the view's coming apart. */
  protected end(): void {}

  start(): void {
    this.act = this.intro();
  }
  step(dt: number): void {
    const { f, g } = this;
    this.open = Math.max(0, this.open - dt);
    f.mem.open = this.open;
    const share = f.hp / f.hpMax;
    const p = share <= 0.33 ? 3 : share <= 0.66 ? 2 : 1;
    if (p > this.phase && !this.busy) {
      this.phase++;
      f.mem.phase = this.phase;
      this.cancel();
      this.busy = true;
      g.bus.emit('boss', { foe: f, state: 'phase', phase: this.phase });
      this.act = this.change(this.phase);
    }
    this.fall_(dt);
    this.wave_(dt);
    this.tick(dt);
    if (f.dead) return;
    this.act ??= this.pick();
    if (this.act.next(dt).done) {
      this.busy = false;
      this.act = null;
    }
  }
  guard(amount: number): number {
    const { f } = this;
    amount *= this.busy ? 0.25 : this.open > 0 ? this.soft : this.hard;
    // however hard you hit, every phase gets its turn
    if (this.phase < 3) amount = Math.min(amount, Math.max(1, f.hp - f.hpMax * (this.phase === 1 ? 0.659 : 0.329)));
    return amount;
  }
  /** Stop everything it was about to do. */
  cancel(): void {
    this.act = null;
    this.f.tell = 0;
    this.open = this.f.mem.open = 0;
    for (const m of this.marks) m.end();
    this.marks.clear();
    for (const q of this.falls.splice(0)) q.object?.removeFromParent();
    for (const w of this.waves.splice(0)) this.unwave(w);
  }
  died(): void {
    const { f, g } = this;
    this.cancel();
    const staff = this.adds.filter((a) => !a.dead);
    staff.forEach((a, i) => g.after(0.7 + i * 0.16, () => !a.dead && g.foes.includes(a) && g.hurtFoe(a, a.hpMax * 40, Math.sin(i * 2.4), Math.cos(i * 2.4), { push: 7, crit: false, quiet: true })));
    f.wx = f.wz = 0;
    this.end();
  }
  drop(): void {
    this.cancel();
  }

  // ─────────────── words for scripts ───────────────

  protected go(state: string): void {
    this.f.state = state;
    this.f.st = 0;
    this.f.wx = this.f.wz = 0;
  }
  protected *wait(seconds: number, each?: (dt: number, k: number) => void): Act {
    for (let t = 0; t < seconds; ) {
      const dt = yield;
      t += dt;
      each?.(dt, Math.min(1, t / seconds));
    }
  }
  /** The warning: fills the marks and f.tell, then clears them on the frame it goes off. */
  protected *wind(state: string, kind: string, seconds: number, marks: Telegraph[], aim?: (k: number, dt: number) => void): Act {
    const { f, g } = this;
    this.go(state);
    f.tell = 0;
    g.claim(f, 'melee', seconds + 0.3);
    g.bus.emit('tell', { foe: f, kind });
    yield* this.wait(seconds, (dt, k) => {
      f.tell = k;
      for (const m of marks) m.set(k);
      aim?.(k, dt);
    });
    f.tell = 0;
    for (const m of marks) this.unmark(m);
  }
  protected strike(state: string, kind: string): void {
    this.go(state);
    this.g.bus.emit('foeAct', { foe: this.f, kind });
  }
  /** Down and hittable. */
  protected *rest(state: string, seconds: number, kind = 'open'): Act {
    this.open = seconds;
    this.strike(state, kind);
    yield* this.wait(seconds);
    this.open = 0;
  }
  protected mark(t: Telegraph): Telegraph {
    this.marks.add(t);
    return t;
  }
  protected unmark(t: Telegraph): void {
    if (this.marks.delete(t)) t.end();
  }
  protected say(text: string, once = true): void {
    if (once && this.said.has(text)) return;
    this.said.add(text);
    this.g.say(text, this.who);
  }
  protected toHero(): { d: number; yaw: number; dx: number; dz: number } {
    const { f, g } = this;
    const dx = g.hero.x - f.x;
    const dz = g.hero.z - f.z;
    const d = Math.hypot(dx, dz) || 0.001;
    return { d, yaw: yawOf(dx, dz), dx: dx / d, dz: dz / d };
  }
  protected face(dt: number, rate: number, goal = this.toHero().yaw): number {
    const off = wrapAngle(goal - this.f.yaw);
    this.f.yaw += clamp(off, -rate * dt, rate * dt);
    return off;
  }
  /** Hurt the Fitter, thrown away from (x, z). */
  protected bite(mult: number, x: number, z: number, o: { push?: number; status?: Status } = {}): boolean {
    const h = this.g.hero;
    const d = dist(h.x, h.z, x, z) || 1;
    return this.g.hurtHero(this.f.bite * mult, this.f, (h.x - x) / d, (h.z - z) / d, { push: 7, ...o });
  }
  /** A shove of the camera that fades with distance from the Fitter. */
  protected thump(power: number, x = this.f.x, z = this.f.z): void {
    const h = this.g.hero;
    this.g.impact(power * clamp(1.25 - dist(h.x, h.z, x, z) / 16, 0.3, 1), Math.sin(this.f.yaw), Math.cos(this.f.yaw));
  }
  /** Bring (x, z) inside the walls. */
  protected inside(x: number, z: number, r: number): Spot {
    const q = this.room;
    const p = { x: clamp(x, q.x0 + r, q.x1 - r), z: clamp(z, q.z0 + r, q.z1 - r) };
    this.g.land.collide(p, Math.min(r, 0.9));
    return p;
  }
  /** Crates in the way aren't in the way for long. */
  protected trample(x: number, z: number, r: number): void {
    const { g } = this;
    for (const p of g.land.props)
      if (p.hp > 0 && !p.used && p.solid && dist(p.x, p.z, x, z) < r + p.r && !g.heroIn(p.x, p.z, 0.2)) g.blast(p.x, p.z, 0.05, 'foe', 0);
  }

  /** Is that cell floor? Cover and walls aren't. */
  protected open_(x: number, z: number): boolean {
    const { grid: q } = this.g.land;
    const i = Math.floor(x) - q.ox;
    const j = Math.floor(z) - q.oz;
    return i >= 0 && j >= 0 && i < q.w && j < q.h && q.walk[j * q.w + i] === 1;
  }
  /** How far it is to the edge of the room. */
  protected reach(x: number, z: number, yaw: number): number {
    const q = this.room;
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    const tx = Math.abs(dx) < 1e-4 ? 99 : ((dx > 0 ? q.x1 : q.x0) - x) / dx;
    const tz = Math.abs(dz) < 1e-4 ? 99 : ((dz > 0 ? q.z1 : q.z0) - z) / dz;
    return clamp(Math.min(tx, tz), 0, 26);
  }
  /** The same for something `r` wide that can't climb. */
  protected clearTo(x: number, z: number, yaw: number, r: number): number {
    const end = this.reach(x, z, yaw);
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    for (let q = r; q < end; q += 0.25) for (const s of [-r * 0.7, 0, r * 0.7]) if (!this.open_(x + dx * q + dz * s, z + dz * q - dx * s)) return q;
    return end;
  }
  /** Particles `up` metres off whatever the floor is there. Floors climb a long way. */
  protected burst(kind: Parameters<Game['fx']['burst']>[0], x: number, up: number, z: number, o?: Parameters<Game['fx']['burst']>[4]): void {
    this.g.fx.burst(kind, x, this.g.land.heightAt(x, z) + up, z, o);
  }

  // ─────────────── things in the air and on the floor ───────────────

  /** Something lands on a marked circle after `time` seconds. With `from` it is thrown; without, it drops out of the dark. */
  protected fall(o: { x: number; z: number; r: number; time: number; bite: number; from?: V3; apex?: number; spin?: number; geometry?: THREE.BufferGeometry; push?: number; status?: Status; then?: (x: number, z: number) => void }): void {
    const { g } = this;
    const floor = g.land.heightAt(o.x, o.z);
    const object = o.geometry ? new THREE.Mesh(o.geometry, g.stage.matLoose) : null;
    if (object) {
      object.frustumCulled = false;
      object.rotation.set(g.rng() * 3, g.rng() * 6, 0);
      g.stage.scene.add(object);
    }
    this.falls.push({ x: o.x, z: o.z, r: o.r, t: 0, time: o.time, from: o.from ?? null, apex: o.apex ?? 3, spin: o.spin ?? 5, floor, tele: this.mark(g.fx.circle(o.x, o.z, o.r)), object, bite: o.bite, push: o.push ?? 6, status: o.status, then: o.then });
    this.fall1(this.falls[this.falls.length - 1], 0);
  }
  private fall1(q: Fall, dt: number): void {
    const k = Math.min(1, q.t / q.time);
    q.tele.set(k);
    if (!q.object) return;
    if (q.from) q.object.position.set(q.from[0] + (q.x - q.from[0]) * k, q.from[1] + (q.floor + 0.3 - q.from[1]) * k + q.apex * 4 * k * (1 - k), q.from[2] + (q.z - q.from[2]) * k);
    else q.object.position.set(q.x, q.floor + 15 * (1 - k * k), q.z);
    q.object.rotation.x += q.spin * dt;
    q.object.rotation.z += q.spin * 0.6 * dt;
  }
  private fall_(dt: number): void {
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const q = this.falls[i];
      q.t += dt;
      this.fall1(q, dt);
      if (q.t < q.time) continue;
      this.falls.splice(i, 1);
      this.unmark(q.tele);
      q.object?.removeFromParent();
      if (this.g.heroIn(q.x, q.z, q.r - 0.2)) this.bite(q.bite, q.x, q.z, { push: q.push, status: q.status });
      this.trample(q.x, q.z, q.r * 0.6);
      q.then?.(q.x, q.z);
    }
  }
  /** A low ring that spreads along the floor. Dodge through it. */
  protected wave(x: number, z: number, o: { r?: number; end?: number; speed?: number; bite?: number } = {}): void {
    const { g } = this;
    const mesh = new THREE.Mesh((waveGeo ??= makeWave()).clone(), g.stage.matLoose);
    mesh.frustumCulled = false;
    mesh.position.set(x, g.land.heightAt(x, z), z);
    g.stage.scene.add(mesh);
    const w: Wave = { x, z, r: o.r ?? 1.4, end: o.end ?? 11, speed: o.speed ?? 6.4, bite: o.bite ?? 0.8, hit: false, mesh };
    this.waves.push(w);
    shapeWave(w, this.room);
  }
  private wave_(dt: number): void {
    const h = this.g.hero;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += w.speed * dt;
      if (w.r > w.end) {
        this.waves.splice(i, 1);
        this.unwave(w);
        continue;
      }
      shapeWave(w, this.room);
      if (!w.hit && h.act !== 'dodge' && w.r < w.end - 0.5 && Math.abs(dist(h.x, h.z, w.x, w.z) - w.r + 0.15) < 0.34) w.hit = this.bite(w.bite, w.x, w.z, { push: 5 });
    }
  }
  private unwave(w: Wave): void {
    w.mesh.removeFromParent();
    w.mesh.geometry.dispose();
  }

  /** Let staff out, never more than five at once. */
  protected staff(kind: FoeKind, n: number, x: number, z: number, yaw: number): number {
    const { g } = this;
    for (let i = this.adds.length - 1; i >= 0; i--) if (this.adds[i].dead) this.adds.splice(i, 1);
    n = Math.min(n, 5 - this.adds.length);
    for (let i = 0; i < n; i++) {
      const a = yaw + (n > 1 ? (i / (n - 1) - 0.5) * 1.5 : 0);
      const p = this.inside(x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, 0.5);
      const q = g.spawn(kind, p.x, p.z, { enc: this.f.enc, awake: true });
      q.yaw = a;
      q.kx = Math.sin(a) * 9;
      q.kz = Math.cos(a) * 9;
      this.adds.push(q);
      this.burst('dust', p.x, 0.5, p.z, { dx: Math.sin(a), dz: Math.cos(a), power: 0.3, n: 4 });
    }
    return Math.max(0, n);
  }
}

// ─────────────── rings on the floor ───────────────

const WAVE_N = 44;
let waveGeo: THREE.BufferGeometry | null = null;
/** A wedge of a wave: steep pale front, long red back. x = angle, y = height share, z = metres behind the crest. */
function makeWave(): THREE.BufferGeometry {
  const s = new Shape();
  for (let i = 0; i < WAVE_N; i++) {
    const a = i;
    const b = i + 1;
    s.quad([b, 0, -1], [a, 0, -1], [a, 1, 0], [b, 1, 0], { color: 0xb8301a, top: 0xf0683a, tile: 'plain', glow: 0.9 });
    s.quad([b, 1, 0], [a, 1, 0], [a, 0, 0.2], [b, 0, 0.2], { color: 0xffe9c8, top: 0xffe9c8, tile: 'plain', glow: 1 });
  }
  const g = s.build();
  g.userData.at = (g.attributes.position.array as Float32Array).slice();
  return g;
}
function shapeWave(w: Wave, q: Room): void {
  const at = waveGeo!.userData.at as Float32Array;
  const p = w.mesh.geometry.attributes.position;
  const a = p.array as Float32Array;
  const left = clamp((w.end - w.r) / 2.2, 0, 1);
  const tail = Math.min(0.75, w.r * 0.5) * left;
  for (let i = 0; i < a.length; i += 3) {
    const th = (at[i] / WAVE_N) * Math.PI * 2;
    const r = Math.max(0, w.r + at[i + 2] * (at[i + 2] < 0 ? tail : 1));
    a[i] = Math.sin(th) * r;
    a[i + 1] = 0.05 + at[i + 1] * 0.42 * left;
    a[i + 2] = Math.cos(th) * r;
  }
  // it stops at the walls: a piece with a corner outside folds away to nothing
  for (let i = 0; i < a.length; i += 9) {
    let out = false;
    for (let j = i; j < i + 9; j += 3) out ||= a[j] + w.x < q.x0 || a[j] + w.x > q.x1 || a[j + 2] + w.z < q.z0 || a[j + 2] + w.z > q.z1;
    if (out) for (let j = i + 3; j < i + 9; j += 3) (a[j] = a[i]), (a[j + 1] = a[i + 1]), (a[j + 2] = a[i + 2]);
  }
  p.needsUpdate = true;
}

// ─────────────── bodies ───────────────

/** Everything a view needs apart from its pose. Hits wash it pale rather than strobing something this big. */
export abstract class BossBody implements FoeView {
  readonly object = new THREE.Group();
  protected rigs: Rig[] = [];
  protected lamps: Lamp[] = [];
  protected heat = 0;
  protected loose = new Loose();
  constructor(
    protected stage: Stage,
    protected f: Foe,
  ) {}
  abstract pose(f: Foe, dt: number, t: number): void;
  protected own<R extends Rig>(r: R): R {
    this.rigs.push(r);
    this.object.add(r.object);
    return r;
  }
  protected lamp(r: number, color: number): Lamp {
    const l = this.stage.addLamp(0, -50, 0, r, color);
    this.lamps.push(l);
    return l;
  }
  protected finish(dt: number): void {
    // too big to be dazed, and it doesn't stop to be shocked either
    this.f.status.dizzy = 0;
    this.loose.step(dt);
    for (const r of this.rigs) {
      if (this.heat > 0) r.tint(1, 0.27, 0.2, this.heat);
      r.update(dt);
    }
  }
  flash(v: number): void {
    for (const r of this.rigs) r.flash(v * 0.3);
  }
  tint(r: number, g: number, b: number, k: number): void {
    for (const q of this.rigs) q.tint(r, g, b, k);
  }
  gone(v: number): void {
    for (const r of this.rigs) r.gone(v);
  }
  dispose(): void {
    mindOf(this.f)?.drop();
    for (const l of this.lamps) this.stage.lamps.delete(l);
    for (const r of this.rigs) r.dispose();
    this.object.removeFromParent();
  }
}

export function bossDef(d: Omit<FoeDef, 'role' | 'view' | 'think' | 'init' | 'guard' | 'onDeath'>, mind: (f: Foe, g: Game) => Mind, body: (stage: Stage, f: Foe) => BossBody): FoeDef {
  return {
    ...d,
    role: 'boss',
    view: body,
    init(f, g) {
      f.yaw = f.enc ? yawOf(g.hero.x - f.x, g.hero.z - f.z) : 0;
      const m = mind(f, g);
      minds.set(f, m);
      m.start();
    },
    think: (f, _g, dt) => minds.get(f)?.step(dt),
    guard: (f, _g, amount) => minds.get(f)?.guard(amount) ?? amount,
    onDeath: (f) => minds.get(f)?.died(),
  };
}

const DOWN = new THREE.Vector3(0, -1, 0);
const va = new THREE.Vector3();
const vb = new THREE.Vector3();
const vc = new THREE.Vector3();

/** Turn a part built along −Y to point along (x, y, z). */
export function point(o: THREE.Object3D, x: number, y: number, z: number): void {
  o.quaternion.setFromUnitVectors(DOWN, va.set(x, y, z).normalize());
}
/** Two rigid parts, both built hanging along −Y, from hip to foot with the knee out toward `pole`. */
export function limb(upper: THREE.Object3D, lower: THREE.Object3D, hip: THREE.Vector3, foot: THREE.Vector3, a: number, b: number, pole: THREE.Vector3): void {
  va.subVectors(foot, hip);
  const d = clamp(va.length(), Math.abs(a - b) + 0.01, a + b - 0.01);
  va.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, a * a - x * x));
  vb.copy(pole).addScaledVector(va, -pole.dot(va)).normalize();
  vc.copy(hip).addScaledVector(va, x).addScaledVector(vb, y);
  upper.position.copy(hip);
  upper.quaternion.setFromUnitVectors(DOWN, vb.subVectors(vc, hip).normalize());
  lower.position.copy(vc);
  lower.quaternion.setFromUnitVectors(DOWN, vb.subVectors(foot, vc).normalize());
}
/** A cable of rigid parts, each 1 m long along −Y, stretched along a curve from a to b that passes near `via`. */
export function cable(parts: THREE.Object3D[], a: THREE.Vector3, b: THREE.Vector3, via: THREE.Vector3): void {
  const n = parts.length;
  const p = va.copy(a);
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n;
    const u = 1 - t;
    vb.set(u * u * a.x + 2 * u * t * via.x + t * t * b.x, u * u * a.y + 2 * u * t * via.y + t * t * b.y, u * u * a.z + 2 * u * t * via.z + t * t * b.z);
    const o = parts[i];
    o.position.copy(p);
    vc.subVectors(vb, p);
    const l = vc.length() || 0.001;
    o.quaternion.setFromUnitVectors(DOWN, vc.divideScalar(l));
    o.scale.set(1, l * 1.06, 1);
    p.copy(vb);
  }
}

/** Three springs. */
export class Spring3 {
  readonly p = new THREE.Vector3();
  private s: [Spring, Spring, Spring];
  constructor(x: number, y: number, z: number, stiff = 120, damp = 12) {
    this.s = [new Spring(x, stiff, damp), new Spring(y, stiff, damp), new Spring(z, stiff, damp)];
    this.p.set(x, y, z);
  }
  get v(): V3 {
    return [this.s[0].v, this.s[1].v, this.s[2].v];
  }
  step(x: number, y: number, z: number, dt: number, stiff?: number, damp?: number): THREE.Vector3 {
    if (stiff !== undefined) for (const s of this.s) (s.stiff = stiff), (s.damp = damp ?? s.damp);
    return this.p.set(this.s[0].step(x, dt), this.s[1].step(y, dt), this.s[2].step(z, dt));
  }
  /** Follow exactly, keeping a sensible speed for when it's let go. */
  hold(x: number, y: number, z: number, dt: number): THREE.Vector3 {
    [x, y, z].forEach((q, i) => {
      if (dt > 0) this.s[i].v = clamp((q - this.s[i].x) / dt, -30, 30);
      this.s[i].x = q;
    });
    return this.p.set(x, y, z);
  }
}

/** Parts that have come off: thrown, bounced, settled. */
export class Loose {
  private bits: { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; r: number }[] = [];
  has(o: THREE.Object3D): boolean {
    return this.bits.some((b) => b.o === o);
  }
  off(root: THREE.Object3D, o: THREE.Object3D, v: V3, w: V3, r = 0.3): void {
    if (this.has(o)) return;
    root.attach(o);
    this.bits.push({ o, v: new THREE.Vector3(...v), w: new THREE.Vector3(...w), r });
  }
  step(dt: number): void {
    if (dt <= 0) return;
    for (const b of this.bits) {
      b.v.y -= 17 * dt;
      b.o.position.addScaledVector(b.v, dt);
      b.o.rotation.x += b.w.x * dt;
      b.o.rotation.y += b.w.y * dt;
      b.o.rotation.z += b.w.z * dt;
      if (b.o.position.y < b.r && b.v.y < 0) {
        b.o.position.y = b.r;
        b.v.y = b.v.y < -1.4 ? -b.v.y * 0.34 : 0;
        b.v.x *= 0.55;
        b.v.z *= 0.55;
        b.w.multiplyScalar(0.45);
      }
    }
  }
}

/** Feet that stay where they were put down until the body has moved too far from them. World space. */
export class Feet {
  readonly at: { x: number; y: number; z: number; ax: number; az: number; k: number }[];
  constructor(
    readonly rest: readonly V3[],
    readonly o: { stride: number; time: number; lift: number; groups: number },
  ) {
    this.at = rest.map(() => ({ x: NaN, y: 0, z: 0, ax: 0, az: 0, k: 1 }));
  }
  step(f: Foe, dt: number, spread: number, landed?: (i: number, x: number, z: number) => void, slide = 0): void {
    const c = Math.cos(f.yaw);
    const s = Math.sin(f.yaw);
    const { stride, time, lift, groups } = this.o;
    const want = this.rest.map(([x, , z]) => ({ x: f.x + (x * c + z * s) * spread + f.vx * time * 0.7, z: f.z + (-x * s + z * c) * spread + f.vz * time * 0.7 }));
    let up = -1;
    let worst = -1;
    let far = stride;
    this.at.forEach((p, i) => {
      // models in the lineup walk on the spot
      p.x -= f.vx * slide * dt;
      p.z -= f.vz * slide * dt;
      const d = Math.hypot(want[i].x - p.x, want[i].z - p.z);
      if (!(d < stride * 5)) Object.assign(p, { x: want[i].x, z: want[i].z, y: 0, k: 1 });
      else if (p.k < 1) up = i % groups;
      else if (d > far) {
        far = d;
        worst = i % groups;
      }
    });
    const turn = up >= 0 ? up : worst;
    this.at.forEach((p, i) => {
      const d = Math.hypot(want[i].x - p.x, want[i].z - p.z);
      if (p.k >= 1 && i % groups === turn && d > stride * 0.45 && up < 0) Object.assign(p, { k: 0, ax: p.x, az: p.z });
      if (p.k >= 1 || dt <= 0) return;
      p.k = Math.min(1, p.k + dt / time);
      const e = p.k * p.k * (3 - 2 * p.k);
      p.x = p.ax + (want[i].x - p.ax) * e;
      p.z = p.az + (want[i].z - p.az) * e;
      p.y = Math.sin(p.k * Math.PI) * lift;
      if (p.k >= 1) landed?.(i, p.x, p.z);
    });
  }
}
/** World to the boss's own axes. */
export function local(f: Foe, x: number, y: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const dx = x - f.x;
  const dz = z - f.z;
  const c = Math.cos(f.yaw);
  const s = Math.sin(f.yaw);
  return out.set(dx * c - dz * s, y - f.y, dx * s + dz * c);
}
export function world(f: Foe, x: number, y: number, z: number): V3 {
  const c = Math.cos(f.yaw);
  const s = Math.sin(f.yaw);
  return [f.x + x * c + z * s, f.y + y, f.z - x * s + z * c];
}
