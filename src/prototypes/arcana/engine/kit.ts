/**
 * The scene-building kit. `SceneDef.build(k)` describes a world with parts, lights, particles and
 * cameras; it runs in a worker and must stay pure. `SceneDef.tick(r, t)` animates it on the main
 * thread: t runs 0 → 1 over one loop and everything must match at the ends.
 */
import type { SoundscapeRecipe } from '../contracts';
import { meshGrid, type FaceMesh } from './mesh';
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
}
export interface NodeOpts {
  at?: V3;
  /** Degrees, order Y·X·Z. */
  rot?: V3;
  scale?: number;
  parent?: string;
  /** Parts that share a group get one ink outline around the lot. Default: the root ancestor's name. */
  group?: string;
  /** false = no ink outline. */
  ink?: boolean;
  wave?: Wave;
  /** Let this part poke out through the card's frame toward the viewer. */
  pop?: boolean;
  /** false = casts no shadow. */
  shadow?: boolean;
  /** How much each voxel's own facet shows, 0 smooth … 0.3 chiselled. Default 0.1. */
  crisp?: number;
}
export interface SkySpec {
  /** Up to six colour stops by elevation, −1 straight down … 0 horizon … 1 straight up. Blended smoothly. */
  stops: [number, number][];
  /** 0–1 how many stars. */
  stars?: number;
  starColor?: number;
  /** Sun or moon in the sky, with a halo and fine engraved rays. */
  disc?: { dir: V3; size: number; color: number; halo?: number; rays?: number; power?: number; turns?: number };
  /** Painted clouds behind everything, lit by the sun. cover 0–1, scale = detail, drift per loop. */
  clouds?: { cover: number; light: number; dark: number; scale?: number; drift?: number; from?: number; to?: number };
}
export interface LightSpec {
  /** Direction the light comes FROM. */
  dir?: V3;
  /** Mood of the shadows and light. Or six multipliers [r, g, b] from deep shadow to full light. */
  tones?: keyof typeof TONES | V3[];
  /** Back light that catches the edges. */
  rim?: { color: number; power?: number; dir?: V3 };
  /** Half-width of the area that gets cast shadows, and its centre. */
  area?: { r: number; at: V3 };
  shadow?: boolean;
  /** Colour of the direct light (highlights, glints on metal). */
  sun?: number;
  /** What the ground bounces back up onto undersides and into metal. */
  ground?: number;
  fog?: { color: number; near: number; far: number; max?: number };
  /** Low mist lying between two heights, thicker with distance. Uses the fog colour. */
  mist?: { bottom: number; top: number; amount: number };
  /** Strength of the fine dark line around shapes, 0–1. */
  ink?: number;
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
}
export interface LandData { rect: LandSpec['rect']; scroll: [number, number]; nx: number; nz: number; pos: Float32Array; nor: Float32Array; tw: number; th: number; tex: Uint8Array }
export interface WaterSpec {
  y: number;
  rect: [number, number, number, number]; // x0 z0 x1 z1
  /** deep, shallow, foam */
  colors: [number, number, number];
  /** Wavelets travelled per half loop, x and z. */
  flow?: [number, number];
  /** Size of the wavelets. */
  scale?: number;
  /** Height of the swell in voxels. */
  swell?: number;
  /** How strongly it mirrors the sky, 0–1. */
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
  /** Soft lit veils instead of voxels: dust, smoke, incense, mist, spray. The number is how dense, 0–1 (true = 0.5). */
  puff?: boolean | number;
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
  /** Soft miniature focus: units in front of / behind `at` that stay sharp, then how far until fully soft. */
  focus?: { sharp: number; fade: number; strength?: number };
}

export interface NodeData extends NodeOpts { name: string; mesh: number; id: number; unit: number }
export interface SceneData {
  nodes: NodeData[];
  meshes: FaceMesh[];
  sky: SkySpec;
  light: LightSpec;
  lamps: LampSpec[];
  water: WaterSpec[];
  land: LandData[];
  particles: ParticleSpec[];
  world: WorldCam;
  bloom: number;
  faces: number;
}

/** Eye distance (units) the card window is composed for. The window is 208 wide at z = 0. */
export const CARD_EYE = 760;

export class Kit {
  readonly data: SceneData = {
    nodes: [], meshes: [], lamps: [], water: [], land: [], particles: [], faces: 0, bloom: 0.5,
    sky: { stops: [[0, 0x8ccbe4]] }, light: {},
    world: { eye: [0, 170, 560], at: [0, 170, 0], fit: [200, 330] },
  };
  private byName = new Map<string, NodeData>();
  private groups = new Map<string, number>();

  /**
   * A part sculpted in clay (see clay.ts). `res` voxels per unit: 1.5–2 for faces, hands and heroes,
   * 1 for props, 0.5 for distant land. `soft` = how smooth the surface light is (1 crisp … 3 very soft).
   * `crisp` = how much each voxel's facet shows, 0 (land, clouds) … 0.3; default 0.1.
   * `cull` leaves out face directions no camera can see: 'z-' backs, 'y-' undersides.
   */
  clay(name: string, o: NodeOpts & { res?: number; soft?: number; cull?: string; merge?: boolean }, draw: (c: Clay) => void): string {
    const c = new Clay(), { res = 1, soft = 2, cull = '', merge, ...rest } = o;
    draw(c);
    const g = c.bake(res);
    let mesh = -1;
    if (g) {
      const m = meshGrid(g, merge ?? !o.wave, cull, soft);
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
  private node(name: string, o: NodeOpts, mesh: number, unit = 1): string {
    if (this.byName.has(name)) throw new Error(`duplicate part "${name}"`);
    if (o.parent && !this.byName.has(o.parent)) throw new Error(`"${name}": no parent "${o.parent}"`);
    const parent = o.parent ? this.byName.get(o.parent)! : undefined;
    const group = o.group ?? parent?.group ?? name;
    if (!this.groups.has(group)) this.groups.set(group, (this.groups.size % 250) + 1);
    const { at, rot, scale, wave, pop, shadow, ink, crisp } = o;
    const n: NodeData = {
      name, at, rot, scale, wave, unit, shadow, crisp, parent: o.parent, group, mesh,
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
    this.data.land.push({ rect: [x0, z0, x1, z1], scroll: [l.scroll?.period ?? 0, l.scroll?.laps ?? 0], nx, nz, pos, nor, tw, th, tex });
  }
  particles(p: ParticleSpec): void { this.data.particles.push(p); }
  /** The camera once you are inside. */
  world(w: WorldCam): void { this.data.world = w; }
  /** Strength of the light bleeding off glowing voxels, 0–1. */
  bloom(b: number): void { this.data.bloom = b; }
}

/** Shadow-to-light ramps. Cool shadows, warm light, never grey. */
export const TONES = {
  day: [[0.26, 0.25, 0.42], [0.45, 0.44, 0.62], [0.67, 0.65, 0.78], [0.86, 0.84, 0.88], [1.0, 0.985, 0.95], [1.10, 1.08, 1.0]],
  gold: [[0.28, 0.20, 0.36], [0.49, 0.36, 0.49], [0.73, 0.57, 0.61], [0.92, 0.79, 0.73], [1.05, 0.96, 0.85], [1.15, 1.07, 0.93]],
  dusk: [[0.18, 0.15, 0.35], [0.34, 0.28, 0.53], [0.55, 0.46, 0.68], [0.79, 0.66, 0.74], [0.99, 0.85, 0.80], [1.13, 0.99, 0.86]],
  storm: [[0.19, 0.22, 0.33], [0.34, 0.39, 0.50], [0.54, 0.60, 0.69], [0.75, 0.80, 0.86], [0.94, 0.97, 0.99], [1.08, 1.09, 1.07]],
  night: [[0.10, 0.11, 0.26], [0.19, 0.22, 0.43], [0.32, 0.36, 0.60], [0.50, 0.56, 0.78], [0.70, 0.78, 0.94], [0.92, 1.0, 1.08]],
  hall: [[0.20, 0.15, 0.25], [0.37, 0.29, 0.38], [0.58, 0.48, 0.53], [0.79, 0.69, 0.69], [0.97, 0.89, 0.83], [1.12, 1.03, 0.92]],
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
export const wave = (t: number, cycles = 1, phase = 0): number => Math.sin(6.283185307 * (cycles * t + phase));
export const saw = (t: number, cycles = 1, phase = 0): number => (((cycles * t + phase) % 1) + 1) % 1;
/** Bump that rises and falls once inside [a,b] of the loop, else 0. */
export const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 2);
export const ease = (t: number): number => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
