/** Bits shared by everything worn on the body: brackets, loose parts, and small helpers for traits. */
import * as THREE from 'three';
import { clamp, Spring } from '../core/math';
import type { Burst, Foe, Game, KitMotion } from '../core/types';
import { Shape, type Look, type V3 } from '../look/mesh';
import type { Stage } from '../look/stage';

/** The stores' paint shelf. Nothing here is oxide orange: that's the Fitter's. */
export const C = {
  /** Every fitting is this yellow, so you can see where the object stops and the Fitter starts. */
  bracket: 0xf2ba2e,
  steel: 0xa9b2ad,
  pale: 0xbcc2be,
  iron: 0x4c5358,
  dark: 0x2c3034,
  brass: 0xd0a040,
  cream: 0xcfc6a8,
  enamel: 0xcfcdbd,
  blue: 0x6c94bc,
  navy: 0x34486a,
  red: 0xb23c34,
  rust: 0x9a5236,
  rose: 0xcf6f82,
  wood: 0x855a3c,
  walnut: 0x5c3a2c,
  concrete: 0xb4aea4,
  khaki: 0x8c8450,
  sage: 0x83a08a,
  plum: 0x6d4a62,
  lamp: 0xffcf86,
  tube: 0xd6ecec,
} as const;

// ───────────── building ─────────────

/** Thin strut between two points: open-ended, so it costs 2 triangles a side. */
export function rod(s: Shape, a: V3, b: V3, r: number, color: number, o: Look & { sides?: number; r2?: number } = {}): Shape {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(o.r2 ?? r, r, len, o.sides ?? 3, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return s.geo(g, { tile: 'steel', color, ...o });
}
/** Struts through a list of points. */
export function rods(s: Shape, path: readonly V3[], r: number, color: number, o: Look & { sides?: number } = {}): Shape {
  for (let i = 1; i < path.length; i++) rod(s, path[i - 1], path[i], r, color, o);
  return s;
}
/** A flat round face, looking along +Z until it's turned. */
export function disc(s: Shape, r: number, color: number, o: Look & { sides?: number } = {}): Shape {
  return s.geo(new THREE.CircleGeometry(r, o.sides ?? 7), { color, tile: 'plain', ...o });
}
/** The inside faces of a shape, for pots, bells and shades you can see into. */
export function lining(s: Shape, of: Shape): Shape {
  for (let i = 0; i < of.pos.length / 3; i += 3)
    for (const j of [i, i + 2, i + 1]) {
      s.pos.push(of.pos[j * 3], of.pos[j * 3 + 1], of.pos[j * 3 + 2]);
      s.nor.push(-of.nor[j * 3], -of.nor[j * 3 + 1], -of.nor[j * 3 + 2]);
      s.col.push(of.col[j * 3], of.col[j * 3 + 1], of.col[j * 3 + 2]);
      s.uvs.push(of.uvs[j * 2], of.uvs[j * 2 + 1]);
      s.dat.push(of.dat[j * 4], of.dat[j * 4 + 1], of.dat[j * 4 + 2], of.dat[j * 4 + 3]);
    }
  return s;
}
/** Free quad drawn from both sides. */
export function leaf(s: Shape, a: V3, b: V3, c: V3, d: V3, o: Look = {}): Shape {
  return s.quad(a, b, c, d, o).quad(b, a, d, c, o);
}

/** Yellow clamp round the cap of the lamp, with the lug everything bolts to. */
export function clampRing(s: Shape): Shape {
  return s
    .cyl(0.235, 0.235, 0.09, { at: [0, -0.03, 0], color: C.bracket, tile: 'plain', sides: 8, open: true })
    .box(0.12, 0.13, 0.08, { at: [0, -0.02, -0.25], color: C.bracket, tile: 'plain' });
}
/** Down the back, over the shoulder and down the chest: depth, height, following the jacket. */
const STRAP = [[-0.05, 0.135], [0.03, 0.225], [0.15, 0.265], [0.25, 0.22], [0.315, 0.14], [0.35, 0.04], [0.39, -0.12], [0.385, -0.2]] as const;
/** Two yellow shoulder straps and a plate on the back. */
export function harness(s: Shape, plate = true): Shape {
  for (const x of [-0.235, 0.235])
    for (let i = 1; i < STRAP.length; i++) {
      const [z0, y0] = STRAP[i - 1];
      const [z1, y1] = STRAP[i];
      s.quad([x - 0.036, y1, z1], [x + 0.036, y1, z1], [x + 0.036, y0, z0], [x - 0.036, y0, z0], { color: C.bracket, tile: 'plain' });
    }
  if (plate) s.box(0.5, 0.09, 0.1, { at: [0, 0.13, -0.09], color: C.bracket, tile: 'plain' });
  return s;
}

/** A group with one mesh in it. */
export function root(stage: Stage, s: Shape): THREE.Group {
  const g = new THREE.Group();
  g.add(stage.mesh(s));
  return g;
}
/** A loose part: the shape is modelled around the point it turns on. */
export function part(stage: Stage, parent: THREE.Object3D, s: Shape, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): THREE.Mesh {
  const m = stage.mesh(s);
  m.position.set(at[0], at[1], at[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

// ───────────── moving ─────────────

/** Something hanging (k > 0) or standing (k < 0) loose: it trails when you run and keeps swinging when you stop. */
export class Lag {
  private p: Spring;
  private r: Spring;
  private was = 0;
  private pulse = 0;
  private rx: number;
  private rz: number;
  constructor(
    readonly node: THREE.Object3D,
    private k = 1,
    stiff = 60,
    damp = 5,
    private max = 0.9,
  ) {
    this.p = new Spring(0, stiff, damp);
    this.r = new Spring(0, stiff * 0.8, damp);
    this.rx = node.rotation.x;
    this.rz = node.rotation.z;
  }
  step(dt: number, m: KitMotion): void {
    const v = clamp(m.vz, -9, 9);
    this.p.kick((v - this.was) * 0.55);
    this.was = v;
    const hot = Math.max(m.swing, m.hit, m.soup, m.dodge);
    if (hot > this.pulse + 0.4) {
      this.p.kick(1.6);
      this.r.kick(m.swing > 0.5 ? 2.6 : -2);
    }
    this.pulse = hot;
    const go = Math.min(1, m.speed / 4);
    const x = this.p.step(v * 0.035 + Math.sin(m.t * 12) * 0.07 * go + Math.sin(m.t * 1.6) * 0.025, dt);
    const z = this.r.step(Math.sin(m.t * 6) * 0.13 * go - clamp(m.turn, -8, 8) * 0.04, dt);
    this.node.rotation.x = this.rx + clamp(x, -this.max, this.max) * this.k;
    this.node.rotation.z = this.rz + clamp(z, -this.max, this.max) * this.k;
  }
  kick(x: number, z = 0): void {
    this.p.kick(x);
    this.r.kick(z);
  }
}

/** A trait tells its model something happened: the trait sets 1, the model reads it and lets it fade. */
export class Cue {
  v = 0;
  fire(): void {
    this.v = 1;
  }
  fade(dt: number, seconds: number): number {
    return (this.v = Math.max(0, this.v - dt / seconds));
  }
}

/** Two or three lumps of steam that rise and shrink. `heat` 0–1 is how hard it's going. */
export class Steam {
  private lumps: THREE.Mesh[] = [];
  private t = 0;
  constructor(
    stage: Stage,
    parent: THREE.Object3D,
    private at: V3,
    n = 2,
    private size = 0.11,
  ) {
    for (let i = 0; i < n; i++) this.lumps.push(part(stage, parent, new Shape().geo(new THREE.OctahedronGeometry(1), { color: 0xd8dedc, tile: 'plain', glow: 0.3 }), at, [i, i * 2, 0]));
    this.step(0, 0);
  }
  step(dt: number, heat: number): void {
    this.t += dt * (0.55 + heat * 1.4);
    for (let i = 0; i < this.lumps.length; i++) {
      const k = (this.t + i / this.lumps.length) % 1;
      const l = this.lumps[i];
      l.position.set(this.at[0] + Math.sin(k * 5 + i * 2) * 0.05, this.at[1] + k * (0.35 + heat * 0.4), this.at[2] - k * 0.12);
      l.scale.setScalar(Math.max(0.001, this.size * Math.sin(k * Math.PI) * (0.55 + heat * 1.1)));
      l.rotation.y = k * 3 + i;
    }
  }
}

// ───────────── behaving ─────────────

/** State that belongs to one running game, so a trait's counters never leak into the next one. */
export function per<T extends object>(make: () => T): (g: Game) => T {
  const all = new WeakMap<Game, T>();
  return (g) => {
    let v = all.get(g);
    if (!v) all.set(g, (v = make()));
    return v;
  };
}
/** Build once, hand out copies: for things thrown into the world. */
export function stamp(make: () => Shape): (stage: Stage) => THREE.Mesh {
  let geo: THREE.BufferGeometry | null = null;
  return (stage) => new THREE.Mesh((geo ??= make().build()), stage.matLoose);
}
export function puff(g: Game, kind: Burst, x: number, z: number, r: number, n: number, power = 0.5): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.fx.burst(kind, x + Math.sin(a) * r, g.hero.y + 0.5, z + Math.cos(a) * r, { power, n: 4, dx: Math.sin(a), dz: Math.cos(a) });
  }
}
/** Something left on the floor that does its work every `every` seconds and then goes away. It belongs to the floor. */
export function leave(g: Game, o: { x: number; z: number; r: number; life: number; every: number; object: THREE.Object3D; each(f: Foe): void; end?(): void }): void {
  o.object.position.set(o.x, g.land.heightAt(o.x, o.z) + 0.04, o.z);
  g.land.root.add(o.object);
  let left = Math.round(o.life / o.every);
  const step = () => {
    for (const f of g.foesIn(o.x, o.z, o.r)) o.each(f);
    if (--left > 0) g.after(o.every, step);
    else {
      o.object.removeFromParent();
      o.end?.();
    }
  };
  g.after(o.every, step);
}
/** Shift a foe by about `metres` in a direction. Heavy ones move less and bolted-down ones not at all. */
export function shift(f: Foe, dx: number, dz: number, metres: number): void {
  if (f.def.mass === Infinity || f.def.role === 'boss') return;
  // knockback fades with a time constant of 0.11 s
  const v = metres / 0.11 / Math.max(1, Math.sqrt(f.def.mass));
  f.kx = dx * v;
  f.kz = dz * v;
}
export const mine = (via: string): boolean => via === 'tool' || via === 'finisher';
