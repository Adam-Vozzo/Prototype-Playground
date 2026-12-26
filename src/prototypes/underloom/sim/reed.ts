import * as T from 'three';
import type { Area, V3 } from '../game/types';
import type { Loom } from '../game/game';
import type { Zone } from '../game/solids';
import { random } from '../look/paint';
import { air, skyPars } from '../look/air';
import { patch } from './goods/shade';

/** Metres from tooth to tooth along a bar and from bar to bar, and how the comb lies across the place. */
const PITCH = 8.4,
  ROW = 17,
  TURN = 0.31;
/** The part of the comb near enough to see: teeth along a bar, and bars. */
const NX = 22,
  NZ = 11,
  TEETH = NX * NZ;
/** Half a tooth's width. */
const HALF = 1.7;
/** Seconds: falling, lying where it fell, being hauled up again. */
const FALL = 0.15,
  DOWN = 0.45,
  HAUL = 1.15;
/** How many throw a shadow. */
const PATCHES = 20;
/** Hanging this high it is out of sight. */
const AWAY = 96;
const cs = Math.cos(TURN),
  sn = Math.sin(TURN),
  turn = `mat2(${[cs, sn, -sn, cs].map((v) => v.toFixed(5)).join(', ')})`;
const down = new T.Vector3(0, -1, 0),
  v = new T.Vector3();

interface Tooth {
  /** Which place in the endless comb it stands for just now. */
  i: number;
  j: number;
  x: number;
  z: number;
  /** What it will come down on, and whether that was measured since the last blow. */
  land: number;
  known: boolean;
  seed: number;
  /** Some hang metres higher than the rest. */
  short: number;
  lost: boolean;
}

/**
 * The reed: rows of iron teeth as thick as a house wall is long, let down out of the fog a notch for every stroke of
 * the Toll, drawn up and dropped for every wave of the Beat. Each tooth is a real place in the world and stops on
 * whatever is under it, so a slab that holds one off is a slab that will do for you.
 */
export class Reed {
  /** Where the teeth near the hero struck last: x, y, z in threes. */
  readonly feet: number[] = [];
  private mesh: T.Mesh;
  private mat: T.ShaderMaterial;
  private game: Loom | null = null;
  private teeth: Tooth[] = [];
  private at = new Float32Array(TEETH * 4);
  private attr = new T.InstancedBufferAttribute(this.at, 4).setUsage(T.DynamicDrawUsage);
  /** Height of the hanging tips over `ref`, and its speed. */
  private y = AWAY;
  private vy = 0;
  /** The hero's storey, followed slowly. */
  private ref = 0;
  /** Where it can't come in. */
  private roof: T.Box3 | null = null;
  private landed = false;
  private next = 0;
  /** The ones close enough to matter, chosen afresh for each blow, and the shadows they are about to fall on. */
  private near: Tooth[] = [];
  private patches: ReturnType<typeof patch>[] = [];

  constructor() {
    for (let k = 0; k < TEETH; k++) this.teeth.push({ i: NaN, j: 0, x: 0, z: 0, land: 0, known: false, seed: 0, short: 0, lost: false });
    const g = new T.InstancedBufferGeometry();
    tooth(g);
    g.setAttribute('aAt', this.attr);
    g.instanceCount = TEETH;
    this.mat = new T.ShaderMaterial({
      uniforms: { ...air, uIron: { value: new T.Color(0x231e2d) }, uWorn: { value: new T.Color(0x6d6577) }, uHot: { value: new T.Color(0xd9482b) }, uGather: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec4 aAt; attribute vec2 face;
        varying vec3 vWorld, vN, vOn; varying float vSeed;
        void main(){
          vec3 p = position;
          vSeed = aAt.w;
          vOn = vec3(face.x, p.y, face.y);
          p.xz = ${turn} * p.xz;
          vN = normal;
          vN.xz = ${turn} * vN.xz;
          vWorld = p + aAt.xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld, vN, vOn; varying float vSeed;
        uniform vec3 uIron, uWorn, uHot; uniform float uGather;
        ${skyPars}
        void main(){
          vec3 to = vWorld - cameraPosition;
          float d = length(to);
          vec3 eye = to / d;
          // Solid while it could still reach you. Past that, and up where it hangs from, the fog has it.
          float gone = max(smoothstep(40., 104., d), smoothstep(24., 74., vWorld.y - cameraPosition.y) * smoothstep(4., 40., d));
          if(gone > .985) discard;
          // Painted at eight texels to the metre: scored down its length, blotched, a pale lip on every arris.
          vec2 t = floor(vOn.xy * 8.) / 8.;
          float score = airHash(vec2(t.x * 8. + vSeed * 90., 2.)), blot = airNoise(t * vec2(1.3, .5) + vSeed * 40.), grit = airHash(t * 8. + vSeed * 7.);
          vec3 n = normalize(vN), c = uIron * (.82 + .3 * score + .34 * (blot - .5) + .16 * (grit - .5));
          c *= .66 + .25 * n.y + .55 * smoothstep(-.4, 1., dot(n, normalize(vec3(.35, .3, .8))));
          c = mix(c, uWorn * .55, step(.9, abs(vOn.z)) * step(.3, grit) * .55);
          // Bands, and their rivets.
          float up = fract(vOn.y / 11.), band = step(up, .075);
          c = mix(c, uIron * .55, band * .8);
          c = mix(c, uWorn * .7, step(.62, fract(vOn.x * 1.25)) * step(abs(up - .037), .012));
          // The last metres are polished by everything they have ever come down on, and nicked across.
          float bite = smoothstep(3.4, .1, vOn.y + (blot - .5) * 3.), nick = step(.8, airHash(vec2(floor(vOn.y * 5.), vSeed * 31.)));
          c = mix(c, uWorn * (.4 + .35 * score) * (1. - .6 * nick), bite * .7);
          // Drawn up and about to fall: the working edge goes red.
          c = mix(c, uHot * (1.1 + .5 * grit), smoothstep(1.5, .1, vOn.y + (grit - .5) * .5) * uGather * .92);
          c = mix(c, skyTone(eye), gone);
          gl_FragColor = vec4(beaten(drained(c), eye, d), 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(g, this.mat);
    this.mesh.name = 'reed';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** The Toll has begun: hang it over this place, out of sight. */
  /** Where there is a roof it comes down all round. */
  over(area: Area) {
    this.roof = area.sheltered ? area.bounds.clone().expandByVector(v.set(9, 1e3, 9)) : null;
  }
  fit(game: Loom, area: Area) {
    this.game = game;
    if (!this.mesh.parent) game.scene.add(this.mesh);
    this.over(area);
    this.ref = game.player.pos.y;
    this.y = AWAY;
    this.vy = 0;
    this.landed = true;
    this.near.length = 0;
    for (const t of this.teeth) t.i = NaN;
    if (!this.patches.length) for (let k = 0; k < PATCHES; k++) this.patches.push(patch(game));
    this.mesh.visible = true;
  }

  /**
   * `hang`: how many metres above the hero the tips should be. `gather` 0..1 draws them up. `till` and `since`: seconds
   * to the next blow and from the last. `still`: no trembling.
   */
  update(dt: number, hang: number, gather: number, till: number, since: number, still: boolean) {
    const g = this.game;
    if (!g || !this.mesh.visible) return;
    const hero = g.player.pos;
    this.ref += (hero.y - this.ref) * (1 - Math.exp(-dt * 0.8));
    // On a ratchet: quick, with a jolt at the stop.
    this.vy += ((hang - this.y) * 26 - this.vy * 7) * dt;
    this.y += this.vy * dt;
    this.mat.uniforms.uGather.value = gather * gather;
    if (hang >= AWAY && this.y > AWAY - 14) return this.hide();
    // The comb has no end: teeth left behind are used again in front, so the hero is always in the middle of it.
    const i0 = Math.round((hero.x * cs + hero.z * sn) / PITCH) - NX / 2,
      j0 = Math.round((-hero.x * sn + hero.z * cs) / ROW) - (NZ - 1) / 2;
    let measure = till < 0.4 ? 40 : 7;
    for (let n = 0; n < TEETH; n++) {
      // A few are measured each step, starting where the last step left off.
      const k = (n + this.next) % TEETH,
        t = this.teeth[k],
        i = i0 + mod((k % NX) - i0, NX),
        j = j0 + mod(Math.floor(k / NX) - j0, NZ),
        o = k * 4;
      if (t.i !== i || t.j !== j) this.move(t, i, j, o);
      if (t.lost) {
        this.at[o + 1] = 9e4;
        continue;
      }
      if (!t.known && measure > 0) {
        t.known = true;
        t.land = this.floor(t.x, t.z);
        if (!--measure) this.next = k + 1;
      }
      const far = Math.hypot(t.x - hero.x, t.z - hero.z);
      let up = this.ref + this.y - this.vy * (0.02 + t.seed * 0.12) + (t.seed - 0.5) * 1.6 + gather * gather * 3.6 + t.short;
      if (!still) up += Math.sin(g.time * 47 + t.seed * 50) * 0.07 * gather;
      up = Math.max(up, t.land + 1.4 + t.short);
      // Those round the hero on the stroke, those further off a breath later, so it goes outward like a wave.
      const late = Math.max(0, far - 14) * 0.0018,
        to = Math.max(0, till + late),
        from = since - late;
      let s = 0;
      if (to < FALL) s = (1 - to / FALL) ** 2;
      else if (from < 0) s = Math.max(0, 1 + from / FALL) ** 2;
      else if (from < DOWN) s = 1;
      else if (from < DOWN + HAUL) s = 1 - ease((from - DOWN) / HAUL);
      let foot = t.land;
      if (s > 0 && far < 30) foot = Math.max(foot, this.spare(t, hero, g.camera.position));
      this.at[o + 1] = up + (foot - up) * s;
    }
    this.attr.needsUpdate = true;

    if (gather > 0 && this.landed) {
      this.landed = false;
      this.choose(hero);
    } else if (since === 0) this.touchdown();
    // The shadow of each draws in and darkens until there is iron standing in it.
    const k = this.landed ? 1 - Math.min(1, Math.max(0, since - DOWN) / 0.5) : gather;
    for (let n = 0; n < PATCHES; n++) {
      const t = this.near[n],
        wide = this.landed ? 1.35 : 2.6 - 1.25 * gather;
      if (t) this.patches[n](t.x, t.land, t.z, -TURN, HALF * wide, 1.25 * wide, 0.92 * k);
      else this.patches[n](0, 0, 0, 0, 0, 0, 0);
    }
  }
  hide() {
    this.mesh.visible = false;
    this.near.length = 0;
    for (const p of this.patches) p(0, 0, 0, 0, 0, 0, 0);
  }

  private choose(hero: V3) {
    const off = (t: Tooth) => Math.hypot(t.x - hero.x, t.z - hero.z);
    this.near = this.teeth.filter((t) => !t.lost && t.known && t.land > this.ref - 14 && off(t) < 44).sort((a, b) => off(a) - off(b)).slice(0, PATCHES);
  }
  /** Remember where they struck, for the dust, and measure them afresh before the next: things move. */
  private touchdown() {
    this.landed = true;
    this.feet.length = 0;
    for (const t of this.near) {
      t.known = false;
      this.feet.push(t.x, t.land, t.z);
    }
  }
  private move(t: Tooth, i: number, j: number, o: number) {
    t.i = i;
    t.j = j;
    const a = (i + (mod(j, 2) ? 0.5 : 0)) * PITCH,
      b = j * ROW;
    t.x = a * cs - b * sn;
    t.z = a * sn + b * cs;
    // The same tooth is broken in the same way every time you see it.
    t.seed = random(i * 7919 + j * 104729 + 5150)();
    t.short = t.seed > 0.9 ? 5 + (t.seed - 0.9) * 40 : 0;
    t.lost = t.seed < 0.08 || !!this.roof?.containsPoint(v.set(t.x, 0, t.z));
    t.known = false;
    t.land = this.ref - 44;
    this.at[o] = t.x;
    this.at[o + 2] = t.z;
    this.at[o + 3] = t.seed;
  }
  /** The highest thing under its foot. Over a drop it goes on down. */
  private floor(x: number, z: number): number {
    const g = this.game!;
    let best = this.ref - 44;
    for (const [a, b] of FOOT) {
      const h = g.solids.ray(v.set(x + a * cs - b * sn, this.ref + 64, z + a * sn + b * cs), down, 108);
      if (h && h.point.y > best) best = h.point.y;
    }
    for (const s of g.solids.zones) if (s.kind === 'shelter' && s.on !== false && over(s, x, z)) best = Math.max(best, s.box.max.y + 0.25);
    return best;
  }
  /** One that would come down on the hero, or between them and the eye, is held off just above. */
  private spare(t: Tooth, hero: V3, eye: V3): number {
    const lx = eye.x - hero.x,
      lz = eye.z - hero.z,
      k = Math.max(0, Math.min(1, ((t.x - hero.x) * lx + (t.z - hero.z) * lz) / (lx * lx + lz * lz || 1)));
    if (Math.hypot(t.x - hero.x - lx * k, t.z - hero.z - lz * k) > HALF + 0.9) return -1e9;
    return hero.y + 2 + Math.max(0, eye.y - hero.y - 0.8) * k;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.mesh.removeFromParent();
  }
}
const FOOT = [[0, 0], [-HALF * 0.7, 0], [HALF * 0.7, 0], [0, -0.7], [0, 0.7]];
const mod = (a: number, n: number) => ((a % n) + n) % n;
const ease = (k: number) => k * k * (3 - 2 * k);
const over = (s: Zone, x: number, z: number) => x > s.box.min.x - HALF && x < s.box.max.x + HALF && z > s.box.min.z - HALF && z < s.box.max.z + HALF;

/** One tooth, tip at the origin: a six-sided blade with a wedge at the bottom, 120 m of it above. */
function tooth(g: T.BufferGeometry) {
  // Height, half width, half thickness.
  const cuts = [[0, 0.42, 0.12], [0.7, 0.72, 0.34], [5.5, 1.36, 0.7], [10.4, HALF, 0.95], [120, HALF, 0.95]],
    sides = [[-1, 0], [-0.58, 1], [0.58, 1], [1, 0], [0.58, -1], [-0.58, -1]],
    pos: number[] = [],
    face: number[] = [];
  // `face`: how far across, and -1 or 1 on an arris.
  const put = (c: number[], s: number[], edge: number) => {
    pos.push(s[0] * c[1], c[0], s[1] * c[2]);
    face.push(s[0] * c[1] + s[1] * 3, edge);
  };
  for (let k = 1; k < cuts.length; k++)
    for (let i = 0; i < 6; i++) {
      const a = sides[i],
        b = sides[(i + 1) % 6],
        lo = cuts[k - 1],
        hi = cuts[k];
      put(lo, a, -1), put(lo, b, 1), put(hi, b, 1);
      put(lo, a, -1), put(hi, b, 1), put(hi, a, -1);
    }
  for (let i = 1; i < 5; i++) put(cuts[0], sides[0], 0), put(cuts[0], sides[i + 1], 0), put(cuts[0], sides[i], 0);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('face', new T.Float32BufferAttribute(face, 2));
  g.computeVertexNormals();
}
