/**
 * The scene-building kit. `SceneDef.build(k)` describes a world with parts, lights, particles and
 * cameras; it runs in a worker and must stay pure. `SceneDef.tick(r, t)` animates it on the main
 * thread: t runs 0 → 1 over one loop and everything must match at the ends.
 */
import type { SoundscapeRecipe } from '../contracts';
import { meshGrid, slim, type SurfaceMesh } from './mesh';
import { Clay, type V3 } from './clay';

/** Travelling wave along a part (cloth, hair, flags, grass, wings of flame). */
export interface Wave {
  /** Where the wave is pinned, in part space. */
  from: V3;
  /** Direction from the pin to the free end; its length is the distance over which it reaches full strength. */
  along: V3;
  /** Displacement at the free end. */
  amp: V3;
  /** Whole cycles per loop (integer). */
  cycles: number;
  /** Number of wavelengths along the part. */
  waves?: number;
  phase?: number;
  /** Drawings per loop for this part; default is the scene's `k.hold`. 0 = smooth. */
  hold?: number;
}
export interface NodeOpts {
  at?: V3;
  /** Degrees, order Y·X·Z. */
  rot?: V3;
  scale?: number;
  parent?: string;
  /** Parts that share a group get one ink outline around the lot. Default: the root ancestor's name. */
  group?: string;
  /** false = no outline. 'soft' = outlined in its own darker colour (clouds, foam, far things). */
  ink?: boolean | 'soft';
  wave?: Wave;
  /** Let this part poke out through the card's frame toward the viewer. */
  pop?: boolean;
  /** false = casts no shadow. */
  shadow?: boolean;
  /** How dark its shadow side is: 1 full … 0.3 a whisper (clouds, far things). Default 1. */
  shade?: number;
  /** How readily it falls into shade: 0.1 only what turns from the sun, 0.5 all but what faces it (stiff cloth). Default 0.1. */
  turn?: number;
}
export interface SkySpec {
  /** Up to six colour stops by elevation, −1 straight down … 0 horizon … 1 straight up. Blended smoothly. */
  stops: [number, number][];
  /** 0–1 how many stars. */
  stars?: number;
  starColor?: number;
  /** Sun or moon in the sky, with flat rings of light and cut-paper rays. */
  disc?: { dir: V3; size: number; color: number; halo?: number; rays?: number; power?: number; turns?: number };
}
export interface LightSpec {
  /** Direction the light comes FROM. */
  dir?: V3;
  /** Mood of the shadows and light. Or three multipliers [r, g, b]: deep, shade, lit. */
  tones?: keyof typeof TONES | V3[];
  /** Half-width of the area that gets cast shadows, and its centre. */
  area?: { r: number; at: V3 };
  shadow?: boolean;
  fog?: { color: number; near: number; far: number; max?: number };
  /** Low mist lying between two heights, thicker with distance. Uses the fog colour. */
  mist?: { bottom: number; top: number; amount: number };
  /** How dark the outline is, 0 (each thing's own dark) … 1 (ink). */
  ink?: number;
  inkColor?: number;
}
export interface LampSpec {
  at: V3;
  parent?: string;
  color: number;
  radius: number;
  power?: number;
  /** 0 steady … 1 guttering. */
  flicker?: number;
}
/** Ground: a smooth surface with a crisp painted skin. Use it for all land and floors; dress it with clay. */
export interface LandSpec {
  rect: [number, number, number, number]; // x0 z0 x1 z1
  height?: (x: number, z: number) => number;
  /** Colour at a point. Return [colour, 1] for a wet or polished spot. */
  color: number | ((x: number, z: number, h: number) => number | [number, 1]);
  /** Units per height sample (default 5) and per colour texel (default 1). */
  cell?: number;
  texel?: number;
  /**
   * Streams along +x (or −x with negative laps): `laps` whole periods per loop. Height and colour must
   * repeat every `period` units (use `loopNoise`), and the rect must cover the view plus one period.
   */
  scroll?: { period: number; laps: number };
  /** Draw a thin line along its crest where it stands in front of something. Default true. */
  ink?: boolean;
  shade?: number;
}
export interface LandData { rect: LandSpec['rect']; scroll: [number, number]; nx: number; nz: number; pos: Float32Array; nor: Float32Array; tw: number; th: number; tex: Uint8Array; ink: boolean; shade: number }
export interface WaterSpec {
  y: number;
  rect: [number, number, number, number]; // x0 z0 x1 z1
  /** Body, broad lighter patches and strokes, foam. Three flat colours, not too far apart. */
  colors: [number, number, number];
  /** How far the drawn strokes drift in their life, x and z, in stroke lengths. */
  flow?: [number, number];
  /** Size of the wavelets (default 6): 3 a pond, 6 a river, 12 open sea. */
  scale?: number;
  /** Height of the slow swell in units. */
  swell?: number;
  /** How many strokes are foam, 0–1. */
  shine?: number;
  ripples?: [number, number][]; // x,z centres of expanding rings
}
export interface ParticleSpec {
  count: number;
  colors: number[];
  /** Box the particles live in: centre and full size. */
  center: V3;
  box: V3;
  /** Voxels per second; snapped so the loop is seamless. */
  velocity?: V3;
  /** Sideways wander in voxels. */
  sway?: number;
  /** Cube size in voxels. */
  size?: number;
  /** Stretch along the velocity (rain, sparks). */
  stretch?: number;
  glow?: number;
  /** Fade in and out over each life. */
  twinkle?: boolean;
  parent?: string;
}
/** Dust thrown up along a path: solid drawn lumps that swell, run together and sink away. */
export interface TrailSpec {
  /** Where the lumps are born, and how fast they are left behind (units per second). */
  from: V3;
  velocity: V3;
  /** How many are alive at once, and for how long each lives (snapped so the loop closes). */
  count: number;
  life: number;
  /** Radius when full grown. */
  size: number;
  colors: number[];
  /** Bursts: how many times in one life the lumps come thick, and when in the loop's beat (0…1). */
  pulse?: [number, number];
  /** How far they wander from the line. */
  spread?: V3;
  shade?: number;
  parent?: string;
}
export interface WorldCam {
  eye: V3;
  at: V3;
  /** Width and height around `at` that must stay on screen at any aspect ratio. */
  fit: [number, number];
  /** Degrees the user can look around: yaw ±, pitch down / up. */
  yaw?: number;
  pitch?: [number, number];
}

export interface NodeData extends NodeOpts { name: string; mesh: number; id: number; unit: number }
export interface SceneData {
  nodes: NodeData[];
  meshes: SurfaceMesh[];
  sky: SkySpec;
  light: LightSpec;
  lamps: LampSpec[];
  water: WaterSpec[];
  land: LandData[];
  particles: ParticleSpec[];
  trails: TrailSpec[];
  /** Drawings per loop for cloth and hair. 0 = smooth. */
  hold: number;
  world: WorldCam;
  /** Degrees the card's picture is seen from above. */
  tilt: number;
  /** The lowest the eye may go when the card is tipped, units. */
  low: number;
  faces: number;
}

/** Eye distance (units) the card window is composed for. The window is 208 wide at z = 0. */
export const CARD_EYE = 760;
/**
 * The scene point at depth z that shows at (x, y) of the printed picture: measure the scan, then place things at any depth.
 * `h` = height of the picture (366 numbered minors, 341 cards with a title), `tilt` = what the scene gives `k.tilt`.
 */
export const onCard = (x: number, y: number, z: number, h = 366, tilt = 0): V3 => {
  const a = (tilt * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), d = y - h / 2, Y = (d * (1 - (z * c) / CARD_EYE) + z * s) / (c + (d * s) / CARD_EYE);
  return [(x * (CARD_EYE - Y * s - z * c)) / CARD_EYE, Y + h / 2, z];
};

export class Kit {
  readonly data: SceneData = {
    nodes: [], meshes: [], lamps: [], water: [], land: [], particles: [], trails: [], hold: 0, faces: 0, tilt: 0, low: 60,
    sky: { stops: [[0, 0x8ccbe4]] }, light: {},
    world: { eye: [0, 170, 560], at: [0, 170, 0], fit: [200, 330] },
  };
  private byName = new Map<string, NodeData>();
  private groups = new Map<string, number>();

  /**
   * A part sculpted in clay (see clay.ts). `res` cells per unit: 1.5 for faces, hands and heroes, 1 for
   * props, 0.5 for distant land. `soft` = how far light is rounded over small bumps: 0.5 keeps every
   * edge (armour, blades), 1 normal, 2.5 broad quiet shapes (animals, clouds). `back: false` leaves out the
   * far side of things nobody can walk around (clouds, distant land).
   */
  clay(name: string, o: NodeOpts & { res?: number; soft?: number; back?: boolean }, draw: (c: Clay) => void): string {
    const c = new Clay(), { soft = 1, back, ...rest } = o;
    // Nothing finer than the picture can show.
    let size = o.scale ?? 1;
    for (let p = o.parent; p; p = this.byName.get(p)?.parent) size *= this.byName.get(p)?.scale ?? 1;
    const res = Math.min(o.res ?? 1, size * 2);
    draw(c);
    const g = c.bake(res);
    let mesh = -1;
    if (g) {
      // A sixth of an art pixel, less where the part bends.
      const m = slim(meshGrid(g, soft, back), Math.min(0.4, (0.13 * res) / size) * (o.wave ? 0.4 : 1), Math.max(g.nx, g.ny, g.nz));
      this.data.faces += m.count;
      mesh = this.data.meshes.push(m) - 1;
    }
    // Children and `at` stay in scene units; only the mesh itself is scaled back from its finer grid.
    const w = o.wave;
    return this.node(name, { ...rest, wave: w && { ...w, from: w.from.map((v) => v * res) as unknown as V3, along: w.along.map((v) => v * res) as unknown as V3, amp: w.amp.map((v) => v * res) as unknown as V3 } }, mesh, 1 / res);
  }
  /** Empty pivot to hang parts on. */
  pivot(name: string, o: NodeOpts = {}): string { return this.node(name, o, -1); }
  /** Another copy of an existing part (shares geometry). Children are not copied. */
  copy(name: string, of: string, o: NodeOpts = {}): string {
    const src = this.byName.get(of);
    if (!src) throw new Error(`copy: no part "${of}"`);
    if (src.mesh >= 0) this.data.faces += this.data.meshes[src.mesh].count;
    return this.node(name, { ...src, at: undefined, rot: undefined, parent: undefined, group: undefined, ...o }, src.mesh, src.unit);
  }
  /** A whole model again, with every part that hangs on it: only the place, size and turn in `o` are its own. Its parts are named after it: `tree.leaves` → `tree2.leaves`. */
  again(name: string, of: string, o: NodeOpts = {}): string {
    const all = this.data.nodes.slice(), root = this.byName.get(of), named = new Map([[of, name]]);
    if (!root) throw new Error(`again: no model "${of}"`);
    const own = (g?: string) => (g === undefined || g === root.group ? o.group ?? name : g.startsWith(of) ? name + g.slice(of.length) : `${name}/${g}`);
    this.copy(name, of, { ...o, group: o.group ?? name });
    for (const m of all) {
      const up = m.parent && named.get(m.parent);
      if (!up || m.name === of) continue;
      const n = m.name.startsWith(of) ? name + m.name.slice(of.length) : `${name}/${m.name}`;
      named.set(m.name, n);
      this.copy(n, m.name, { at: m.at, rot: m.rot, parent: up, group: own(m.group) });
    }
    return name;
  }
  private node(name: string, o: NodeOpts, mesh: number, unit = 1): string {
    if (this.byName.has(name)) throw new Error(`duplicate part "${name}"`);
    if (o.parent && !this.byName.has(o.parent)) throw new Error(`"${name}": no parent "${o.parent}"`);
    const parent = o.parent ? this.byName.get(o.parent)! : undefined;
    const group = o.group ?? parent?.group ?? name;
    if (!this.groups.has(group)) this.groups.set(group, (this.groups.size % 250) + 1);
    const { at, rot, scale, wave, pop, shadow, ink, shade, turn } = o;
    const n: NodeData = {
      name, at, rot, scale, wave, unit, shadow, turn, shade: shade ?? parent?.shade, parent: o.parent, group, mesh,
      pop: pop ?? parent?.pop, ink: ink ?? parent?.ink,
      id: (ink ?? parent?.ink) === false ? 0 : this.groups.get(group)!,
    };
    this.byName.set(name, n);
    this.data.nodes.push(n);
    return name;
  }
  sky(s: SkySpec): void { this.data.sky = s; }
  light(l: LightSpec): void { this.data.light = l; }
  lamp(l: LampSpec): void { this.data.lamps.push(l); }
  water(w: WaterSpec): void { this.data.water.push(w); }
  land(l: LandSpec): void {
    // Ground that streams past must repeat on whole cells and texels, or it would twitch as it wraps.
    const [x0, z0, far, z1] = l.rect, whole = (s: number) => (l.scroll ? l.scroll.period / Math.max(1, Math.floor(l.scroll.period / s)) : s);
    const px = whole(Math.max(l.texel ?? 1, (far - x0) / 2000, (z1 - z0) / 2000)), tw = Math.ceil((far - x0) / px), x1 = x0 + tw * px, h = l.height ?? (() => 0);
    const cell = whole(Math.max(l.cell ?? 5, (far - x0) / 250)), nx = Math.ceil((x1 - x0) / cell), nz = Math.min(255, Math.ceil((z1 - z0) / cell));
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3), nor = new Float32Array(pos.length), dx = cell, dz = (z1 - z0) / nz;
    for (let j = 0, o = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, o += 3) {
      const x = x0 + i * dx, z = z0 + j * dz, a = h(x - dx / 2, z) - h(x + dx / 2, z), b = h(x, z - dz / 2) - h(x, z + dz / 2), n = [a / dx, 1, b / dz], q = Math.hypot(...n);
      pos.set([x, h(x, z), z], o); nor.set(n.map((v) => v / q), o);
    }
    const th = Math.ceil((z1 - z0) / px), tex = new Uint8Array(tw * th * 4);
    for (let j = 0, o = 0; j < th; j++) for (let i = 0; i < tw; i++, o += 4) {
      const x = x0 + ((i + 0.5) / tw) * (x1 - x0), z = z0 + ((j + 0.5) / th) * (z1 - z0), c = typeof l.color === 'number' ? l.color : l.color(x, z, h(x, z)), v = typeof c === 'number' ? c : c[0];
      tex[o] = v >> 16; tex[o + 1] = (v >> 8) & 255; tex[o + 2] = v & 255; tex[o + 3] = typeof c === 'number' ? 255 : 128;
    }
    this.data.land.push({ rect: [x0, z0, x1, z1], scroll: [l.scroll?.period ?? 0, l.scroll?.laps ?? 0], nx, nz, pos, nor, tw, th, tex, ink: l.ink !== false, shade: l.shade ?? 1 });
  }
  particles(p: ParticleSpec): void { this.data.particles.push(p); }
  trail(t: TrailSpec): void { this.data.trails.push(t); }
  /** Draw figures as held poses: this many drawings per loop. Use the same number with `held()` in tick. */
  hold(drawings: number): void { this.data.hold = drawings; }
  /** The camera once you are inside. */
  world(w: WorldCam): void { this.data.world = w; }
  /** See the card's picture from a little above, in degrees, so tops, ground and shadows show. */
  tilt(degrees: number): void { this.data.tilt = degrees; }
  /** How low the eye may go when the card is tipped back: above the ground in front (default 60). Pictures in the air can take -400. */
  low(y: number): void { this.data.low = y; }
}

/** Every colour comes flat, lit or in shade; `deep` is only for the insides of folds. Shade is rich and tinted, never grey. */
export const TONES = {
  day: [[0.36, 0.28, 0.42], [0.60, 0.51, 0.64], [1, 1, 1]],
  gold: [[0.40, 0.26, 0.36], [0.62, 0.46, 0.52], [1.04, 0.97, 0.88]],
  dusk: [[0.28, 0.21, 0.42], [0.50, 0.39, 0.60], [1.0, 0.86, 0.84]],
  storm: [[0.30, 0.31, 0.45], [0.52, 0.54, 0.68], [0.92, 0.95, 0.98]],
  night: [[0.16, 0.17, 0.38], [0.32, 0.34, 0.58], [0.68, 0.76, 0.96]],
  hall: [[0.28, 0.20, 0.32], [0.52, 0.41, 0.50], [0.98, 0.89, 0.84]],
} satisfies Record<string, V3[]>;

/** Handles for animating parts. Offsets are relative to the built pose and reset every frame. */
export interface Rig {
  /** Seconds, for reference; prefer t. */
  readonly loop: number;
  /** 0 while the card is in your hand, 1 inside its world. */
  readonly inside: number;
  move(name: string, x: number, y: number, z?: number): void;
  /** Degrees. */
  turn(name: string, x: number, y: number, z?: number): void;
  scale(name: string, s: number): void;
  show(name: string, on: boolean): void;
  /** Shift / shake the world camera (voxels, roll in degrees). Ignored in the card window. */
  camera(dx: number, dy: number, dz: number, roll?: number): void;
  /** Multiply a lamp's power this frame, by index. */
  lamp(i: number, power: number): void;
}
export interface SceneDef {
  /** Seconds per seamless loop. */
  loop: number;
  build(k: Kit): void;
  tick?(r: Rig, t: number): void;
  audio: SoundscapeRecipe;
}
export const defineScene = (s: SceneDef): SceneDef => s;

// ---- loop-safe motion helpers (t is 0…1; whole numbers of cycles always close the loop)
/** t in steps: the moment of the current drawing out of `n` per loop. */
export const held = (t: number, n: number): number => Math.floor(t * n + 1e-6) / n;
/** Key poses: rows of [time 0…1, …values], eased from one to the next and round the loop. */
export const keys = (t: number, rows: readonly (readonly number[])[]): number[] => {
  const n = rows.length, u = ((t % 1) + 1) % 1;
  let i = n - 1;
  while (i > 0 && rows[i][0] > u) i--;
  if (rows[i][0] > u) i = n - 1;
  const a = rows[i], b = rows[(i + 1) % n], span = (b[0] - a[0] + 1) % 1 || 1, f = ease(((u - a[0] + 1) % 1) / span);
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * f);
};
export const wave = (t: number, cycles = 1, phase = 0): number => Math.sin(6.283185307 * (cycles * t + phase));
export const saw = (t: number, cycles = 1, phase = 0): number => (((cycles * t + phase) % 1) + 1) % 1;
/** Bump that rises and falls once inside [a,b] of the loop, else 0. */
export const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 2);
export const ease = (t: number): number => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
