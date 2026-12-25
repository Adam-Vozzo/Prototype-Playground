/**
 * What promotion does to a foe. It wears a rosette, stands in a ring of light, and something small goes round it for
 * every quirk it has. Each quirk does one thing you can see coming and learn:
 *
 * brisk     darts, leaving afterimages            padded    quilted plates soak hits and pop off one by one
 * charged   a shock ring, after a second's warning magnetic  drags you in, in three pulls
 * twinned   splits in two at half health          leaky     leaves damp patches that slow you
 * loud      shouts, and everyone near works harder sprung    crouches, then lands on where you were
 *
 * The simulation itself makes brisk faster and padded tougher. Padding that has all come off stops counting.
 */
import * as THREE from 'three';
import { clamp, ease, TAU } from '../core/math';
import type { Foe, FoeKind, FoeView, Fx, Game, Quirk } from '../core/types';
import { makeLofi } from '../look/material';
import { Shape } from '../look/mesh';
import { Rig, rigModel } from '../look/rig';
import type { Stage } from '../look/stage';
import { face, gapTo, go, ready, sign, signOf, stand, tired, unsign } from './machine';

export const quirkBite = 1.35;

const ALL: readonly Quirk[] = ['brisk', 'padded', 'charged', 'twinned', 'magnetic', 'leaky', 'loud', 'sprung'];
const PADS = 4;
/** Health at which each plate pops. */
const PAD_AT = [0.86, 0.7, 0.55, 0.4] as const;

// ───────────────────────────── what it wears ─────────────────────────────

const charm: Record<Quirk, () => Shape> = {
  // two chevrons, for hurry up
  brisk: () => {
    const s = new Shape();
    for (const x of [-0.07, 0.08]) s.box(0.06, 0.2, 0.07, { at: [x, 0.07, 0], rot: [0, 0, 0.75], color: 0xffe25a, glow: 0.8, tile: 'plain' }).box(0.06, 0.2, 0.07, { at: [x, -0.07, 0], rot: [0, 0, -0.75], color: 0xffe25a, glow: 0.8, tile: 'plain' });
    return s;
  },
  padded: () => new Shape().box(0.26, 0.26, 0.12, { color: 0xd890a8, tile: 'quilt', glow: 0.25 }),
  charged: () => new Shape().slab([[0.02, 0.2], [-0.13, -0.03], [-0.02, -0.03], [-0.05, -0.2], [0.13, 0.05], [0.02, 0.05]], 0.08, { color: 0x9fe8ff, glow: 1, tile: 'plain' }),
  twinned: () => new Shape().box(0.14, 0.2, 0.12, { at: [0.1, 0, 0], color: 0xb48cf0, glow: 0.6, tile: 'plain' }).box(0.14, 0.2, 0.12, { at: [-0.1, 0, 0], color: 0xb48cf0, glow: 0.6, tile: 'plain' }),
  magnetic: () =>
    new Shape()
      .torus(0.12, 0.045, { seg: 5, sides: 4, arc: Math.PI, color: 0xe84848, glow: 0.5, tile: 'plain' })
      .box(0.09, 0.12, 0.09, { at: [0.12, -0.06, 0], color: 0xf4f4f0, glow: 0.7, tile: 'plain' })
      .box(0.09, 0.12, 0.09, { at: [-0.12, -0.06, 0], color: 0xf4f4f0, glow: 0.7, tile: 'plain' }),
  leaky: () => new Shape().cone(0.11, 0.2, { at: [0, 0.1, 0], sides: 6, color: 0x6fb8f0, glow: 0.7, tile: 'plain' }).ball(0.11, { at: [0, -0.02, 0], seg: 6, color: 0x6fb8f0, glow: 0.7, tile: 'plain' }),
  loud: () => new Shape().cyl(0.16, 0.05, 0.22, { rot: [1.3, 0, 0], sides: 7, color: 0xff6a4a, glow: 0.7, tile: 'plain' }),
  sprung: () => {
    const s = new Shape();
    for (let i = 0; i < 4; i++) s.box(0.24, 0.05, 0.05, { at: [0, -0.12 + i * 0.08, 0], rot: [0, 0, i % 2 ? 0.34 : -0.34], color: 0xd8f0a0, glow: 0.6, tile: 'plain' });
    return s;
  },
};

const rosette = () => {
  const s = new Shape();
  s.cyl(0.3, 0.3, 0.06, { rot: [1.57, 0, 0], sides: 9, color: 0x3f63d8, glow: 0.45, tile: 'plain' });
  s.cyl(0.22, 0.22, 0.06, { at: [0, 0, 0.03], rot: [1.57, 0, 0], sides: 9, color: 0x86a4ff, glow: 0.45, tile: 'plain' });
  s.cyl(0.14, 0.14, 0.06, { at: [0, 0, 0.06], rot: [1.57, 0, 0], sides: 8, color: 0xf4e6b8, glow: 0.3, tile: 'plain' });
  for (const k of [-1, 1]) s.box(0.12, 0.34, 0.03, { at: [k * 0.1, -0.36, -0.01], rot: [0, 0, k * 0.26], color: 0x3f63d8, glow: 0.45, tile: 'plain' });
  return s;
};

const names = (q: Quirk) => [`${q}0`, `${q}1`] as const;
const trim = rigModel<string>({
  halo: { shape: new Shape().geo(new THREE.RingGeometry(0.84, 1, 14).rotateX(-Math.PI / 2), { color: 0xffd070, glow: 1, tile: 'plain' }) },
  field: { shape: new Shape().geo(new THREE.RingGeometry(0.97, 1, 22).rotateX(-Math.PI / 2), { color: 0x8fb4ff, glow: 1, tile: 'plain' }) },
  badge: { shape: rosette() },
  ...Object.fromEntries(ALL.flatMap((q) => names(q).map((n) => [n, { shape: charm[q]() }]))),
  ...Object.fromEntries(
    Array.from({ length: PADS }, (_, i) => [
      `pad${i}`,
      { shape: new Shape().box(0.62, 0.62, 0.16, { color: 0xb86a86, top: 0xf0b0c4, tile: 'quilt', taper: 0.9 }).box(0.7, 0.1, 0.18, { color: 0x6a4050, tile: 'webbing' }) },
    ]),
  ),
});

interface Ghost {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  t: number;
}
const GHOST = 0.26;

/** The machine's own view, plus its trimmings. */
class Promoted implements FoeView {
  readonly object: THREE.Object3D;
  private rig: Rig<string>;
  private had: Quirk[];
  private ghosts: Ghost[] = [];
  private ghostT = 0;
  private spin: number;
  private pads = PADS;
  private popped = [9, 9, 9, 9];

  constructor(
    private inner: FoeView,
    private stage: Stage,
    f: Foe,
    private fx: Fx,
  ) {
    this.object = inner.object;
    this.rig = new Rig(trim, stage);
    this.object.add(this.rig.object);
    this.had = [...f.quirks];
    this.spin = f.id;
    const own = (inner as { rig?: Rig }).rig;
    if (this.had.includes('brisk') && own)
      for (let i = 0; i < 3; i++) {
        const mesh = new THREE.Mesh(own.mesh.geometry, makeLofi(stage.world, { rig: true }));
        mesh.matrixAutoUpdate = false;
        mesh.frustumCulled = false;
        mesh.visible = false;
        mesh.material.uniforms.uFlash.value.set(1, 0.86, 0.4, 0.45);
        this.ghosts.push({ mesh, t: 9 });
      }
  }

  pose(f: Foe, dt: number, t: number): void {
    this.inner.pose(f, dt, t);
    const { rig } = this;
    const n = rig.node;
    const k = this.object.scale.x || 1;
    rig.object.rotation.y = -f.yaw;
    rig.reset();
    const hop = (f.mem.hop ?? 0) / k;
    const top = f.h / k + hop;
    const r = f.r / k;
    const out = f.dead ? clamp(f.st / 0.35, 0, 1) : 0;
    this.spin += dt * 1.7;

    n.halo.position.y = 0.05;
    n.halo.rotation.y = t * 0.6;
    n.halo.scale.setScalar(f.away || f.dead ? 0.001 : r + 0.34 + Math.sin(t * 3) * 0.04);
    // the pull is a ring that closes on it, twice, then with every tug
    const pulling = signOf(f, 'pull') ? (((t - f.mem.magneticAt) / 0.45) % 1 + 1) % 1 : f.mem.pull > 0 ? 1 - ((f.mem.pull / 0.42) % 1) : -1;
    n.field.position.y = 0.06;
    n.field.scale.setScalar(pulling < 0 || f.dead ? 0.001 : (PULL * (1 - pulling) + r) / k);
    // pinned where the camera can see it, face up a little
    n.badge.position.set(0, top + 0.42 + Math.sin(t * 2.2) * 0.05 - out * (top + 0.2), 0.05);
    n.badge.rotation.set(-0.5 - out * 1, 0, Math.sin(t * 1.7) * 0.12 + f.ouch * 0.4 + out * 2);

    let i = 0;
    const total = this.had.length * 2;
    for (const q of ALL) {
      const on = this.had.includes(q);
      for (const name of names(q)) {
        const o = n[name];
        if (!on) {
          o.scale.setScalar(0.001);
          continue;
        }
        const a = this.spin + (i++ / total) * TAU;
        const spent = f.quirks.includes(q) ? 1 : 0;
        const R = r + 0.42 + out * 1.6;
        o.position.set(Math.sin(a) * R, top * 0.62 + hop * 0.38 + Math.sin(t * 2.6 + i) * 0.08, Math.cos(a) * R);
        o.rotation.set(-0.5, Math.sin(t * 1.4 + i) * 0.5, 0);
        const lit = q === 'charged' ? signOf(f, 'shock') : q === 'magnetic' ? signOf(f, 'pull') : q === 'loud' ? signOf(f, 'shout') : undefined;
        o.scale.setScalar(Math.max(0.001, spent * (1 - out) * (lit ? 1.5 + Math.sin(t * 16) * 0.2 : 1.05)));
      }
    }

    // plates strapped round it, front and back, left and right
    const pads = this.had.includes('padded') ? (f.mem.pads ?? PADS) : 0;
    while (this.had.includes('padded') && this.pads > pads) {
      this.pads--;
      this.popped[this.pads] = 0;
      this.fx.burst('dust', f.x, f.y + f.h * 0.5, f.z, { power: 0.5, n: 6, color: 0xf0c8d4 });
    }
    for (let p = 0; p < PADS; p++) {
      const o = n[`pad${p}`];
      const a = f.yaw + (p * Math.PI) / 2 + 0.785;
      if (p < pads) {
        o.position.set(Math.sin(a) * (r + 0.02), top * 0.46 + hop * 0.54, Math.cos(a) * (r + 0.02));
        o.rotation.set(-0.12, a, 0, 'YXZ');
        o.scale.setScalar((r / 0.5) * (1 - out));
      } else {
        const q = (this.popped[p] += dt);
        const s = this.had.includes('padded') && q < 0.7 ? 1 - q / 0.7 : 0;
        const R = r + 0.1 + q * 3;
        o.position.set(Math.sin(a) * R, Math.max(0.1, top * 0.46 + q * 3 - q * q * 9), Math.cos(a) * R);
        o.rotation.set(q * 9, a, q * 5, 'YXZ');
        o.scale.setScalar(Math.max(0.001, (r / 0.5) * s));
      }
    }
    rig.update(dt);
    this.haunt(f, dt);
  }

  private haunt(f: Foe, dt: number): void {
    if (!this.ghosts.length) return;
    this.ghostT -= dt;
    const v = Math.hypot(f.vx, f.vz);
    const src = (this.inner as unknown as { rig: Rig }).rig;
    if (this.ghostT <= 0 && v > 2.6 && !f.dead && !f.away) {
      this.ghostT = 0.085;
      const g = this.ghosts.reduce((a, b) => (a.t > b.t ? a : b));
      g.t = 0;
      if (!g.mesh.parent) this.stage.scene.add(g.mesh);
      g.mesh.matrix.copy(src.object.matrixWorld);
      g.mesh.matrixWorldNeedsUpdate = true;
      const from = src.mesh.material.uniforms.uParts.value as THREE.Vector4[];
      const to = g.mesh.material.uniforms.uParts.value as THREE.Vector4[];
      for (let i = 0; i < from.length; i++) to[i].copy(from[i]);
    }
    for (const g of this.ghosts) {
      g.t += dt;
      g.mesh.visible = g.t < GHOST;
      g.mesh.material.uniforms.uGone.value = 0.42 + 0.58 * clamp(g.t / GHOST, 0, 1);
    }
  }
  flash(v: number): void {
    this.inner.flash(v);
    if (this.pads > 0 && this.had.includes('padded')) this.rig.flash(v);
  }
  tint(r: number, g: number, b: number, k: number): void {
    this.inner.tint(r, g, b, k);
  }
  gone(v: number): void {
    this.inner.gone(v);
    this.rig.gone(v);
  }
  dispose(): void {
    this.rig.dispose();
    for (const g of this.ghosts) {
      g.mesh.removeFromParent();
      g.mesh.material.dispose();
    }
    this.inner.dispose();
  }
}

// ───────────────────────────── what it does ─────────────────────────────

/** Some pairs make no sense: a chute can't leap. */
const SWAP: Partial<Record<FoeKind, Partial<Record<Quirk, Quirk>>>> = {
  chute: { brisk: 'padded', sprung: 'charged' },
  tannoy: { loud: 'padded', sprung: 'brisk' },
  linesman: { sprung: 'brisk', magnetic: 'charged' },
  geyser: { sprung: 'brisk', charged: 'twinned' },
};

export function quirkInit(f: Foe, g: Game): void {
  const swap = SWAP[f.kind];
  if (swap) f.quirks = [...new Set(f.quirks.map((q) => swap[q] ?? q))];
  const m = f.mem;
  // different clocks, so two quirks never go off on the same beat
  f.quirks.forEach((q, i) => (m[`${q}At`] = g.time + 2.2 + i * 1.7 + g.rng.range(0, 1)));
  m.pads = f.quirks.includes('padded') ? PADS : 0;
  m.wetX = f.x;
  m.wetZ = f.z;
  f.view = new Promoted(f.view, g.stage, f, g.fx);
}

const NOTHING = { set() {}, move() {}, end() {} };
const SHOCK = 2.4;
const PULL = 6.2;
const SHOUT = 5.5;
const LEAP = 1.55;

export function quirkStep(f: Foe, g: Game, dt: number): void {
  // backwards: padding and twins take themselves off the list
  for (let i = f.quirks.length - 1; i >= 0; i--) STEP[f.quirks[i]](f, g, dt);
}

const again = (f: Foe, g: Game, q: Quirk, lo: number, hi: number) => (f.mem[`${q}At`] = g.time + g.rng.range(lo, hi));
/**
 * Warn for `wait` seconds on the floor, then do it. The sign goes when it's dazed, and then so does the plan.
 * Returns true on the step it goes off.
 */
function warn(f: Foe, g: Game, q: Quirk, key: string, wait: number, make: () => ReturnType<Fx['circle']>, follow: boolean): boolean {
  const m = f.mem;
  const at = m[`${q}At`];
  if (g.time < at) return false;
  const on = `${key}On`;
  if (!m[on]) {
    m[on] = 1;
    sign(f, key, make());
    g.bus.emit('tell', { foe: f, kind: key });
  }
  const s = signOf(f, key);
  if (!s) {
    // dazed out of it
    m[on] = 0;
    again(f, g, q, 2, 3);
    return false;
  }
  const k = clamp((g.time - at) / wait, 0, 1);
  s.set(k);
  if (follow) s.move(f.x, f.z);
  if (k < 1) return false;
  unsign(f, key);
  m[on] = 0;
  return true;
}

const STEP: Record<Quirk, (f: Foe, g: Game, dt: number) => void> = {
  brisk(f, g, dt) {
    const m = f.mem;
    if (m.dart > 0) {
      m.dart -= dt;
      f.wx = m.dartX;
      f.wz = m.dartZ;
      return;
    }
    if (g.time < m.briskAt || f.state !== 'idle' || f.def.speed <= 0) return;
    const l = Math.hypot(f.wx, f.wz);
    if (l < 0.8) return;
    again(f, g, 'brisk', 1.6, 3);
    // off to one side as much as forwards, so it's a dodge and not a charge
    const a = Math.atan2(f.wx, f.wz) + (g.rng.chance(0.5) ? 0.8 : -0.8);
    m.dart = 0.26;
    m.dartX = Math.sin(a) * 7.5;
    m.dartZ = Math.cos(a) * 7.5;
    g.bus.emit('foeAct', { foe: f, kind: 'dart' });
  },

  padded(f, g) {
    const m = f.mem;
    const left = f.hp / f.hpMax;
    let n = 0;
    for (const at of PAD_AT) if (left > at) n++;
    if (n >= m.pads) return;
    m.pads = n;
    g.bus.emit('foeAct', { foe: f, kind: 'padoff' });
    if (n > 0) return;
    f.quirks = f.quirks.filter((q) => q !== 'padded');
  },

  charged(f, g) {
    if (f.away) return;
    const r = SHOCK + f.r;
    if (!warn(f, g, 'charged', 'shock', 1, () => g.fx.circle(f.x, f.z, r), true)) return;
    again(f, g, 'charged', 4.2, 5.6);
    g.bus.emit('foeAct', { foe: f, kind: 'shock' });
    g.fx.ring(f.x, f.z, r, 0x9fe8ff, 0.3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + g.rng.range(0, 0.6);
      g.fx.beam(f.x, f.y + f.h * 0.6, f.z, f.x + Math.sin(a) * r, f.y + 0.1, f.z + Math.cos(a) * r, 0x9fe8ff, 0.12, 0.07);
    }
    if (g.heroIn(f.x, f.z, r)) {
      const d = Math.hypot(g.hero.x - f.x, g.hero.z - f.z) || 1;
      g.hurtHero(f.bite * 0.55, f, (g.hero.x - f.x) / d, (g.hero.z - f.z) / d, { push: 6, status: 'live' });
    }
  },

  magnetic(f, g, dt) {
    const m = f.mem;
    const h = g.hero;
    if (m.pull > 0) {
      const was = m.pull;
      m.pull -= dt;
      const d = Math.hypot(h.x - f.x, h.z - f.z) || 1;
      const beat = Math.floor(was / 0.42) !== Math.floor(m.pull / 0.42);
      if (d > PULL + 1.5 || d < f.r + h.r + 0.25 || h.act === 'dodge' || !g.land.sight(f.x, f.z, h.x, h.z)) return;
      if (beat) {
        // three tugs, each about a metre; a dodge slips it
        h.kx -= ((h.x - f.x) / d) * 9.5;
        h.kz -= ((h.z - f.z) / d) * 9.5;
        g.fx.beam(f.x, f.y + f.h * 0.6, f.z, h.x, h.y + 0.9, h.z, 0x8fb4ff, 0.18, 0.09);
        g.fx.ring(h.x, h.z, 0.9, 0x8fb4ff, 0.2);
        g.bus.emit('foeAct', { foe: f, kind: 'tug' });
      }
      return;
    }
    if (f.away) return;
    // Promoted draws this one: a ring that closes instead of opening
    if (!warn(f, g, 'magnetic', 'pull', 0.9, () => NOTHING, false)) return;
    again(f, g, 'magnetic', 5, 6.5);
    m.pull = 1.27;
    g.bus.emit('foeAct', { foe: f, kind: 'pull' });
  },

  twinned(f, g) {
    if (f.hp > f.hpMax * 0.5 || f.hp <= 0 || f.away) return;
    f.quirks = f.quirks.filter((q) => q !== 'twinned');
    const side = f.yaw + Math.PI / 2;
    const sx = Math.sin(side);
    const sz = Math.cos(side);
    const q = g.spawn(f.kind, f.x + sx * f.r, f.z + sz * f.r, { enc: f.enc, awake: true });
    q.hp = q.hpMax = f.hp;
    q.mem.met = 1;
    q.yaw = f.yaw;
    tired(q, g, 0.8, 1.6);
    // two of nearly the size, thrown apart
    f.r = f.def.r * 1.05;
    f.h = f.def.h * 1.1;
    f.view.object.scale.setScalar(1.1);
    q.view.object.scale.setScalar(1.1);
    q.kx = sx * 9;
    q.kz = sz * 9;
    f.kx = -sx * 9;
    f.kz = -sz * 9;
    g.afflict(f, 'dizzy', 0.5);
    g.afflict(q, 'dizzy', 0.5);
    q.view.flash(1);
    f.view.flash(1);
    g.fx.ring(f.x, f.z, 1.8, 0xb48cf0, 0.35);
    g.fx.burst('star', f.x, f.y + 0.9, f.z, { power: 0.6, n: 5 });
    g.bus.emit('foeAct', { foe: f, kind: 'split' });
  },

  leaky(f, g) {
    const m = f.mem;
    const h = g.hero;
    for (let i = 0; i < 5; i++) {
      const key = WET[i];
      if (!(m[key] > 0)) continue;
      if (g.time > m[key]) {
        m[key] = 0;
        unsign(f, key);
      } else if ((h.x - m[`${key}x`]) ** 2 + (h.z - m[`${key}z`]) ** 2 < 0.95 && h.act !== 'dodge') g.afflict(h, 'damp', 0.35);
    }
    if (g.time < m.leakyAt || f.away) return;
    if ((f.x - m.wetX) ** 2 + (f.z - m.wetZ) ** 2 < 1.4 && f.def.speed > 0) return;
    m.leakyAt = g.time + 0.95;
    m.wetX = f.x;
    m.wetZ = f.z;
    const i = (m.wetN = ((m.wetN ?? 0) + 1) % 5);
    const key = WET[i];
    m[key] = g.time + 4.6;
    m[`${key}x`] = f.x;
    m[`${key}z`] = f.z;
    sign(f, key, g.fx.circle(f.x, f.z, 0.95, 0x3a5a9c)).set(1);
    g.fx.burst('splash', f.x, f.y + 0.2, f.z, { power: 0.25, n: 4 });
    g.bus.emit('foeAct', { foe: f, kind: 'leak' });
  },

  loud(f, g) {
    if (f.away) return;
    if (!warn(f, g, 'loud', 'shout', 0.8, () => g.fx.circle(f.x, f.z, 1.3 + f.r, 0xf0a040), true)) return;
    again(f, g, 'loud', 5.5, 7);
    g.bus.emit('foeAct', { foe: f, kind: 'shout' });
    g.fx.ring(f.x, f.z, SHOUT, 0xff6a4a, 0.4);
    g.fx.ring(f.x, f.z, SHOUT * 0.6, 0xff6a4a, 0.3);
    for (const q of g.foes) {
      if (q === f || q.dead || q.away || !q.awake || q.def.role === 'boss') continue;
      if (Math.hypot(q.x - f.x, q.z - f.z) > SHOUT) continue;
      q.hyped = Math.max(q.hyped, 3.2);
      g.bus.emit('hype', { foe: q });
    }
  },

  sprung(f, g, dt) {
    const m = f.mem;
    const h = g.hero;
    if (f.state !== 'leap') {
      if (g.time < m.sprungAt || f.state !== 'idle' || f.away) return;
      const gap = gapTo(f, g);
      if (gap < 0.9 || gap > 7 || !g.land.sight(f.x, f.z, h.x, h.z) || !g.claim(f, 'melee', 1.6)) return;
      go(f, 'leap');
      m.flown = 0;
      m.toX = h.x;
      m.toZ = h.z;
      sign(f, 'leap', g.fx.circle(h.x, h.z, LEAP));
      g.bus.emit('tell', { foe: f, kind: 'leap' });
    }
    stand(f);
    if (!m.flown) {
      // crouched, with the spot marked. It stops following you two thirds of the way
      f.tell = Math.min(1, f.st / 0.65);
      const s = signOf(f, 'leap');
      if (!s) {
        f.tell = 0;
        go(f, 'idle');
        return;
      }
      if (f.tell < 0.65) {
        m.toX = ease(m.toX, h.x, 0.08, dt);
        m.toZ = ease(m.toZ, h.z, 0.08, dt);
        face(f, g, dt, 0.08);
      }
      s.move(m.toX, m.toZ);
      s.set(f.tell * 0.6);
      if (f.tell < 1) return;
      f.tell = 0;
      f.st = 0;
      m.flown = 1;
      m.fromX = f.x;
      m.fromZ = f.z;
      g.bus.emit('foeAct', { foe: f, kind: 'leap' });
      return;
    }
    if (m.flown === 1) {
      if (!signOf(f, 'leap')) {
        // knocked silly in mid-air: down where it is, and no landing
        m.hop = 0;
        go(f, 'idle');
        again(f, g, 'sprung', 3.4, 5);
        return;
      }
      const k = Math.min(1, f.st / 0.5);
      f.x = m.fromX + (m.toX - m.fromX) * k;
      f.z = m.fromZ + (m.toZ - m.fromZ) * k;
      m.hop = Math.sin(k * Math.PI) * 2.4;
      signOf(f, 'leap')?.set(0.6 + 0.4 * k);
      if (k < 1) return;
      m.hop = 0;
      m.flown = 2;
      f.st = 0;
      unsign(f, 'leap');
      g.fx.burst('dust', f.x, f.y + 0.1, f.z, { power: 0.8, n: 12 });
      g.fx.ring(f.x, f.z, LEAP, 0xffd8a0, 0.25);
      g.impact(0.3, 0, 0);
      g.bus.emit('foeAct', { foe: f, kind: 'land' });
      if (g.heroIn(f.x, f.z, LEAP)) {
        const d = Math.hypot(h.x - f.x, h.z - f.z) || 1;
        g.hurtHero(f.bite, f, (h.x - f.x) / d, (h.z - f.z) / d, { push: 8 });
      }
      return;
    }
    // stuck in the floor for a moment
    if (f.st > 0.7) {
      go(f, 'idle');
      again(f, g, 'sprung', 3.4, 5);
      if (ready(f, g)) tired(f, g, 0.3, 0.8);
    }
  },
};
const WET = ['~wet0', '~wet1', '~wet2', '~wet3', '~wet4'] as const;
