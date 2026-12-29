/**
 * How Selvage is built: leaning houses, sagging roofs, awnings that throw you, washing lines, lamps that swing.
 * Everything goes through the Mason, so scenery, collision and baked light come from the same calls.
 *
 * Face frames: `house` and `wall` hand you a frame whose origin is the bottom middle of a wall, x along it,
 * y up and z out of it. Windows, doors, awnings and shelves are all placed in that frame.
 */
import * as T from 'three';
import type { V3 } from '../../game/types';
import type { Coat, Mason, P } from '../mason';
import { random } from '../../look/noise';
import { tube } from '../../world/kits/line';
import { cell, cut, muralShape, shape } from './paint';

const deg = Math.PI / 180;
const shutters = [0x6fb29a, 0x9a7088, 0xc89a4c, 0x7690a8, 0x8ca860];
export const tint = {
  oak: 0x62484e,
  tar: 0x44323c,
  board: 0x8a7258,
  pale: 0xb9a582,
  lime: 0xd2c09c,
  ochre: 0xbda27a,
  rose: 0xb8917a,
  moss: 0x9a9a78,
  stone: 0xb09a98,
  roof: 0x7c5c60,
  rust: 0x8f5238,
  copper: 0x6f9484,
  brass: 0xb0905a,
  iron: 0x4a4540,
  /** The one loud colour in town. It goes from the gate to Oakum's door and nowhere else. */
  red: 0xd0402c,
  rope: 0xa08a62,
  lamp: 0xffb765,
};
export const oak: Coat = { tex: 'plank', tint: tint.oak, solid: 'wood', uv: 2, cell: 4 };
export const trim: Coat = { ...oak, solid: false };
const glass: Coat = { tex: 'sv-town', solid: false, double: true, cell: 9 };
const cloth: Coat = { tex: 'sv-cut', glow: 0.3, solid: false, double: true, sway: true, cell: 9 };

/** What falls on a thing in these streets, taken over all of them. */
const air = new T.Color(0.86, 0.53, 0.42);
/**
 * For wire, brackets and cord: nobody sees which side of them is lit, yet each of their corners asks the sky, the sun and every lamp
 * about. So their light is painted on with their colour. `k`: more of it, right under a lamp.
 */
export function drawn(c: Coat, k = 1): Coat {
  const t = new T.Color(c.tint ?? 0xffffff),
    g = c.glow ?? 0;
  return { ...c, tint: t.setRGB(...([t.r * (air.r * k * (1 - g) + g), t.g * (air.g * k * (1 - g) + g), t.b * (air.b * k * (1 - g) + g)].map((v) => Math.min(1, v)) as P)).getHex(), glow: 1 };
}

/* ---------- what the Kit leaves for others ---------- */

/**
 * Lamps swing and shutters shut, so the town's scenery only says where they hang; `limbs.ts` draws them, where there is a game. The
 * same goes for the glow round a lamp. Positions are in the Mason's frame of the moment.
 */
export interface Hooks {
  lamp(m: Mason, x: number, y: number, z: number, drop: number, size: number, phase: number): void;
  leaf(m: Mason, x: number, y: number, z: number, open: number, w: number, h: number, color: number, phase: number): void;
  /** Returns its number, for `level`. */
  halo(m: Mason, x: number, y: number, z: number, color: number, size: number, level?: number, waver?: number): number;
  /** The same for a light the water has put out: the glow that isn't there. Somebody may want to show it going. */
  doused?(m: Mason, x: number, y: number, z: number, color: number, size: number, level: number): void;
  /** And for the picture of a lit window, three corners of it: bottom left, bottom right, top left. */
  dark?(m: Mason, corners: [P, P, P], name: string): void;
}
/** What people here handle, sit on or lean on is made for somebody a metre tall. Houses aren't. */
export const HAND = 0.8;
/** Bell-shaped lamp on its chain, hanging from the frame's origin. */
export function lampShape(m: Mason, drop: number, s: number, out = false) {
  const cap: Coat = { tex: 'verdigris', tint: 0x55776a, solid: false, cell: 9 },
    globe: Coat = out ? { ...cap, tint: 0x4c5048 } : { ...cap, tint: 0xffe9b4, glow: 1 };
  if (drop > 0.05) m.bar([0, 0, 0], [0, -drop, 0], 0.02, { ...cap, tint: 0x2f2a24 }, 3);
  m.lathe(0, -drop - 0.3 * s, 0, [[0, 0.24 * s], [0.07 * s, 0.17 * s], [0.22 * s, 0.13 * s], [0.31 * s, 0.03 * s]], 7, cap, false);
  m.lathe(0, -drop - 0.46 * s, 0, [[0, 0.05 * s], [0.06 * s, 0.13 * s], [0.18 * s, 0.13 * s]], 6, globe, false);
  m.lathe(0, -drop - 0.46 * s, 0, [[0, 0.0], [0.002, 0.05 * s]], 6, globe, false);
}
/** One leaf of a pair of shutters, hinged at the frame's origin. `w` is signed: which way it reaches. */
export function leafShape(m: Mason, w: number, h: number, color: number) {
  const c: Coat = { tex: 'sv-town', tint: color, solid: false, cell: 9, double: true },
    uv = cell('shutter');
  for (const z of [0.02, -0.02]) m.quad([0, 0, z], [w, 0, z], [w, h, z], [0, h, z], c, uv);
}

export type Side = 's' | 'n' | 'e' | 'w';
interface Roof {
  /** Which way the ridge runs, in the house's own frame. 'hip' slopes on all four sides. */
  kind: 'x' | 'z' | 'hip' | 'flat';
  rise: number;
  eave?: number;
  sag?: number;
  /** Seen from a street away: one plane to a side, and no more than a dent in the ridge. */
  far?: boolean;
  coat?: Coat;
}
interface House {
  x: number;
  y?: number;
  z: number;
  /** Which way the front faces. */
  yaw: number;
  w: number;
  d: number;
  floors: number[];
  /** How far each storey steps out over the one below, at the front. */
  jetty?: number;
  color: number;
  upper?: number;
  /** What colour its shutters are. Left out: any. */
  shutter?: number;
  /** Texture of each storey; plaster unless you say. */
  tex?: string[];
  /** Height of the rough stone foot. */
  plinth?: number;
  lean?: [number, number];
  roof: Roof;
  /** How far each storey leans for every metre it climbs: sideways, and out over the street. They stay joined; only the whole goes crooked. */
  crook?: [number, number][];
  /** Splayed stone at its corners, as on anything that has had to be stopped from going further. */
  splay?: boolean;
  /** Seen from a street away: bigger patches of light on it, and no brackets under its storeys. */
  broad?: boolean;
  /** Dress a wall. The frame's origin is its bottom middle, z out. */
  face?(floor: number, side: Side, w: number, h: number): void;
  /** Dress the triangle under the roof; origin at the middle of its base. */
  gable?(side: Side, w: number, h: number): void;
}

export class Kit {
  readonly r = random(4127);
  /** What colour this household painted its shutters. */
  private shutter = shutters[0];
  /** Tops of chimneys, for smoke. */
  readonly flues: V3[] = [];
  /** Below this height in the world every lamp and stove is out: the water has been in. */
  drowned = -Infinity;
  /** The colours of the awnings' stripes, once somebody has dyed them. */
  dyes: number[] | null = null;
  constructor(
    readonly m: Mason,
    readonly hooks: Hooks,
  ) {}
  /** The glow you see in the air round a light. */
  halo(x: number, y: number, z: number, color: number, size: number, level = 0.6, waver?: number) {
    if (this.out(x, y, z)) return this.hooks.doused?.(this.m, x, y, z, color, size, level), -1;
    return this.hooks.halo(this.m, x, y, z, color, size, level, waver);
  }
  /** Is a light here under the tide mark? */
  out(x: number, y: number, z: number) {
    return this.m.world(x, y, z).y < this.drowned;
  }
  /** A light, unless the water got to it. */
  light(x: number, y: number, z: number, color: number, radius: number, power: number) {
    if (power > 0 && !this.out(x, y, z)) this.m.lamp(x, y, z, color, radius, power);
  }
  /** Between a and b. */
  pick(a: number, b: number) {
    return a + (b - a) * this.r();
  }

  /** Turned, and standing on something: a lathe with a lid and nothing underneath, where nobody will ever look. */
  stood(x: number, y: number, z: number, rows: [number, number][], n: number, coat: Coat) {
    const [h, r] = rows[rows.length - 1];
    this.m.lathe(x, y, z, rows, n, coat, false);
    this.m.poly(Array.from({ length: n }, (_, i): P => [x + r * Math.sin((i * 2 * Math.PI) / n), y + h, z + r * Math.cos((i * 2 * Math.PI) / n)]), coat);
  }
  /* ---------- timber ---------- */
  /** Squared beam from a to b. Grain runs along it. `skip` 't'/'b' leaves out the far and near ends. */
  beam(a: P, b: P, w: number, h = w, coat: Coat = trim, skip = '') {
    const A = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(A),
      len = v.length();
    v.divideScalar(len);
    const side = new T.Vector3(v.z, 0, -v.x);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    const up = side.clone().cross(v);
    this.m.with(new T.Matrix4().makeBasis(side, v, up).setPosition(A), () => this.m.box(0, 0, 0, w, len, h, coat, skip));
  }
  /** A line that sags: three sides, no ends, few enough corners to have hundreds of. `hold`: one can hang on it. */
  cord(a: P, b: P, sag: number, r: number, coat: Coat, hold = false) {
    const { m } = this,
      n = Math.max(2, Math.min(8, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.6 + sag * 2))),
      len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      c: Coat = drawn({ solid: false, cell: 9, ...coat }),
      [sx, sz] = [(-(b[2] - a[2]) / len) * r, ((b[0] - a[0]) / len) * r],
      at = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t],
      ring = (t: number): P[] => {
        const [x, y, z] = at(t);
        return [[x, y + r * 1.1, z], [x + sx, y - r * 0.6, z + sz], [x - sx, y - r * 0.6, z - sz]];
      };
    for (let i = 0; i < n; i++) {
      const p = ring(i / n),
        q = ring((i + 1) / n);
      for (let j = 0; j < 3; j++) m.quad(p[j], p[(j + 1) % 3], q[(j + 1) % 3], q[j], c);
      if (hold) m.hold(at(i / n), at((i + 1) / n), 'cable');
    }
  }
  /** Frame at a, x running level towards b. */
  along(a: P, b: P, build: (length: number) => void) {
    const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    this.m.at(a[0], a[1], a[2], yaw, () => build(Math.hypot(b[0] - a[0], b[2] - a[2])));
  }
  /** Bracket under a jetty: a thick curved-looking knee, in a face frame, hanging down from y. */
  knee(x: number, y: number, out: number, drop: number, w = 0.22) {
    const m = this.m,
      c: Coat = { ...trim, foot: 0.5 },
      l = x - w / 2,
      r = x + w / 2,
      o = out * 0.96,
      k = out * 0.42,
      j = drop * 0.42;
    m.quad([l, y - drop, 0.02], [r, y - drop, 0.02], [r, y - j, k], [l, y - j, k], c);
    m.quad([l, y - j, k], [r, y - j, k], [r, y - 0.1, o], [l, y - 0.1, o], c);
    m.quad([l, y - 0.1, o], [r, y - 0.1, o], [r, y, o], [l, y, o], c);
    // Split both cheeks from the wall head to the inside of the bend.
    m.poly([[r, y, 0], [r, y, o], [r, y - 0.1, o], [r, y - j, k], [r, y - drop, 0.02]], c);
    m.poly([[l, y, 0], [l, y - drop, 0.02], [l, y - j, k], [l, y - 0.1, o], [l, y, o]], c);
  }

  /* ---------- walls with holes ---------- */
  /** Wall you can see from both sides, in a face frame: outside at z 0, inside at z -t. */
  wall(w: number, h: number, t: number, holes: { x: number; w: number; y: number; h: number }[], out: Coat, inner: Coat, top = false) {
    const m = this.m;
    const pane = (a: number, b: number, lo: number, hi: number) => {
      if (b - a < 0.01 || hi - lo < 0.01) return;
      m.quad([a, lo, 0], [b, lo, 0], [b, hi, 0], [a, hi, 0], lo > 0 ? { ...out, foot: 0 } : out);
      m.quad([b, lo, -t], [a, lo, -t], [a, hi, -t], [b, hi, -t], inner);
    };
    let x = -w / 2;
    for (const o of [...holes].sort((p, q) => p.x - q.x)) {
      const a = o.x - o.w / 2,
        b = o.x + o.w / 2,
        lo = o.y,
        hi = o.y + o.h;
      pane(x, a, 0, h);
      pane(a, b, 0, lo);
      pane(a, b, hi, h);
      m.quad([a, lo, 0], [a, lo, -t], [a, hi, -t], [a, hi, 0], out);
      m.quad([b, lo, -t], [b, lo, 0], [b, hi, 0], [b, hi, -t], out);
      if (lo > 0) m.quad([a, lo, 0], [b, lo, 0], [b, lo, -t], [a, lo, -t], out);
      m.quad([a, hi, -t], [b, hi, -t], [b, hi, 0], [a, hi, 0], out);
      x = b;
    }
    pane(x, w / 2, 0, h);
    // Two walls share the square at their corner: the one across lies a finger lower.
    const y = h - this.across() * 0.014;
    if (top) m.quad([-w / 2, y, 0], [w / 2, y, 0], [w / 2, y, -t], [-w / 2, y, -t], out);
  }

  /** 1 while the frame is turned a quarter round, else 0. For telling two things apart that meet at a corner. */
  across() {
    const e = this.m.frame.elements;
    return Math.abs(e[8]) > Math.abs(e[10]) ? 1 : 0;
  }

  /* ---------- houses ---------- */
  house(o: House) {
    const any = shutters[(this.r() * shutters.length) | 0];
    this.shutter = o.shutter ?? any;
    const m = this.m,
      jet = o.jetty ?? 0,
      crook = o.crook ?? [],
      lean = o.lean ?? [this.pick(-1.6, 1.6), this.pick(-2, 2)];
    m.at(o.x, o.y ?? 0, o.z, o.yaw, () =>
      m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(lean[0] * deg, 0, lean[1] * deg)), () => {
        let y = 0,
          dx = 0,
          dz = 0;
        o.floors.forEach((h, i) => m.with(new T.Matrix4().set(1, 0, 0, dx, 0, 1, 0, y, 0, 0, 1, dz, 0, 0, 0, 1).multiply(new T.Matrix4().makeShear(0, 0, (crook[i] ?? [0, 0])[0], (crook[i] ?? [0, 0])[1], 0, 0)).multiply(new T.Matrix4().makeTranslation(0, -y, 0)), () => {
          const out = jet * i,
            z = out / 2,
            d = o.d + out,
            tex = o.tex?.[i] ?? 'sv-wash',
            [cx, cz] = crook[i] ?? [0, 0];
          const coat: Coat = {
            tex,
            tint: i && o.upper ? o.upper : o.color,
            foot: i ? 0.3 : 0.55,
            cell: o.broad ? 4 : 2.6,
            uv: tex === 'plaster' || tex === 'timbered' || tex === 'sv-wash' ? 4 : 3,
            solid: tex === 'plank' || tex === 'plank' ? 'wood' : 'stone',
          };
          // Sink the ground floor a little so a lean never shows daylight under a wall.
          m.box(0, i ? y : -0.3, z, o.w, i ? h : h + 0.3, d, coat, 'tb');
          if (i && jet) {
            // Of its underside one sees what hangs over the street; the rest lies on the storey below.
            for (const [q0, q1, cell] of [[z + d / 2, z + d / 2 - jet - 0.3, coat.cell], [z + d / 2 - jet - 0.3, z - d / 2, 99]] as const) m.quad([-o.w / 2, y, q1], [o.w / 2, y, q1], [o.w / 2, y, q0], [-o.w / 2, y, q0], { ...coat, cell });
            const c: Coat = { ...trim, foot: 0 };
            this.beam([-o.w / 2 - 0.06, y + 0.06, z + d / 2 + 0.02], [o.w / 2 + 0.06, y + 0.06, z + d / 2 + 0.02], 0.2, 0.2, c);
            const n = Math.max(2, Math.round(o.w / 1.5));
            if (!o.broad) m.at(0, 0, o.d / 2 + jet * (i - 1), 0, () => {
              for (let k = 0; k <= n; k++) this.knee(-o.w / 2 + 0.16 + (k * (o.w - 0.32)) / n, y, jet, 0.75);
            });
          }
          if (tex === 'sv-wash' && i && !o.broad) this.studs(o.w, d, z, y, h);
          const sides: [Side, number, number, number, number][] = [
            ['s', 0, z + d / 2, 0, o.w],
            ['n', 0, z - d / 2, Math.PI, o.w],
            ['e', o.w / 2, z, Math.PI / 2, d],
            ['w', -o.w / 2, z, -Math.PI / 2, d],
          ];
          for (const [side, sx, sz, yaw, w] of sides) m.at(sx, y, sz, yaw, () => o.face?.(i, side, w, h));
          if (!i && o.plinth !== 0) {
            const p = o.plinth ?? 0.7;
            m.box(0, -0.3, 0, o.w + 0.16, p + 0.3, o.d + 0.16, { tex: 'stone', tint: tint.stone, foot: 0.45, cell: 2.6 }, 'tb');
            if (o.splay) for (const a of [-1, 1]) for (const b of [-1, 1]) this.taper(a * (o.w / 2 - 0.12), -0.1, b * (o.d / 2 - 0.12), 1.15, 0.5, 1.7, { tex: 'stone', tint: tint.stone, foot: 0.4, cell: 9 });
          }
          y += h;
          dx += h * cx;
          dz += h * cz;
        }));
        const d = o.d + jet * (o.floors.length - 1);
        m.at(
          dx, y, (d - o.d) / 2 + dz, 0,
          () => this.roof(o.w, d, o.roof, { tex: o.tex?.at(-1) ?? 'sv-wash', tint: o.upper ?? o.color, uv: 4, cell: 3 }, o.gable)
        );
      }),
    );
  }
  /** Square block, `a` wide at the bottom and `b` at the top. No underside. */
  taper(x: number, y: number, z: number, a: number, b: number, h: number, coat: Coat) {
    const [p, q] = [a / 2, b / 2];
    this.m.at(x, y, z, 0, () => {
      for (let i = 0; i < 4; i++) this.m.at(0, 0, 0, (i * Math.PI) / 2, () => this.m.quad([-p, 0, p], [p, 0, p], [q, h, q], [-q, h, q], coat));
      this.m.quad([-q, h, q], [q, h, q], [q, h, -q], [-q, h, -q], coat);
    });
  }
  /** Corner posts and a top plate: the black bones that show through limewash. */
  private studs(w: number, d: number, z: number, y: number, h: number) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = (sx * w) / 2,
          q = z + (sz * d) / 2;
        this.beam([x, y, q], [x, y + h, q], 0.2, 0.2, trim, 'tb');
      }
    this.beam([-w / 2, y + h - 0.08, z + d / 2 + 0.01], [w / 2, y + h - 0.08, z + d / 2 + 0.01], 0.16, 0.14, trim, 'tb');
  }
  /** Roof on a w x d wall top, standing on the frame's origin. Real eaves, a sagging ridge, boards underneath. */
  roof(w: number, d: number, o: Roof, wall: Coat, gable?: House['gable']) {
    const m = this.m,
      e = o.eave ?? 0.55,
      sag = o.sag ?? 0.16,
      coat: Coat = o.coat ?? { tex: 'shingle', tint: tint.roof, uv: 3, solid: 'wood' },
      under: Coat = { ...trim, tint: tint.tar };
    if (o.kind === 'flat') {
      m.ledge(0, 0, 0, w + 0.5, 0.25, d + 0.5, { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2.4 });
      return;
    }
    if (o.kind === 'hip') {
      const half = Math.min(w, d) / 2,
        rx = Math.max(0.3, w / 2 - half * 0.8),
        rz = Math.max(0.3, d / 2 - half * 0.8),
        k = (e * o.rise) / half,
        X = w / 2 + e,
        Z = d / 2 + e,
        t = 0.16;
      // Out over the walls it goes flatter, as a skirt does.
      const top = { ...coat, cell: 2.6 },
        low = k * 0.5,
        [A, B] = [w / 2, d / 2];
      m.quad([-A, 0, B], [A, 0, B], [rx, o.rise, rz], [-rx, o.rise, rz], top);
      m.quad([A, 0, -B], [-A, 0, -B], [-rx, o.rise, -rz], [rx, o.rise, -rz], top);
      m.quad([A, 0, B], [A, 0, -B], [rx, o.rise, -rz], [rx, o.rise, rz], top);
      m.quad([-A, 0, -B], [-A, 0, B], [-rx, o.rise, rz], [-rx, o.rise, -rz], top);
      m.quad([-rx, o.rise, rz], [rx, o.rise, rz], [rx, o.rise, -rz], [-rx, o.rise, -rz], top);
      const out: P[] = [[-X, -low, Z], [X, -low, Z], [X, -low, -Z], [-X, -low, -Z]],
        inn: P[] = [[-A, 0, B], [A, 0, B], [A, 0, -B], [-A, 0, -B]],
        down = (p: P): P => [p[0], p[1] - t, p[2]];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        m.quad(out[i], out[j], inn[j], inn[i], top);
        m.quad(down(out[i]), down(out[j]), out[j], out[i], under);
        m.quad(down(out[j]), down(out[i]), down(inn[i]), down(inn[j]), under);
      }
      return;
    }
    // Work with the ridge along x; turn the frame a quarter for the other way.
    const turn = o.kind === 'z' ? Math.PI / 2 : 0,
      L = o.kind === 'z' ? d : w,
      half = (o.kind === 'z' ? w : d) / 2;
    m.at(0, 0, 0, turn, () => {
      const g = 0.4,
        slope = o.rise / half,
        n = sag > 0.11 && !o.far ? 4 : 2,
        t = 0.15;
      const dip = (i: number) => sag * 4 * (i / n) * (1 - i / n);
      const ridge = (i: number): number => o.rise - dip(i);
      // The slope runs to the wall, just clear of the top of it, and then flatter, out over it: a hat with a brim.
      const wallTop = 0.03;
      // In one plane it must still clear the top of the wall where the ridge hangs lowest.
      const foot = (i: number): number => (o.far ? 0.03 - e * slope + (dip(i) * e) / half : -e * slope * 0.5 - dip(i) * 0.8);
      const X = (i: number) => -L / 2 - g + ((L + 2 * g) * i) / n;
      const Z = half + e;
      for (let i = 0; i < n; i++) {
        const a = X(i),
          b = X(i + 1),
          top = { ...coat, cell: o.far ? 5 : 2.8 },
          j = i + 1;
        if (o.far) {
          m.quad([a, foot(i), Z], [b, foot(j), Z], [b, ridge(j), 0], [a, ridge(i), 0], top);
          m.quad([b, foot(j), -Z], [a, foot(i), -Z], [a, ridge(i), 0], [b, ridge(j), 0], top);
        } else {
          m.quad([a, wallTop, half], [b, wallTop, half], [b, ridge(j), 0], [a, ridge(i), 0], top);
          m.quad([b, wallTop, -half], [a, wallTop, -half], [a, ridge(i), 0], [b, ridge(j), 0], top);
          m.quad([a, foot(i), Z], [b, foot(j), Z], [b, wallTop, half], [a, wallTop, half], top);
          m.quad([b, foot(j), -Z], [a, foot(i), -Z], [a, wallTop, -half], [b, wallTop, -half], top);
        }
        m.quad([a, foot(i) - t, Z], [b, foot(j) - t, Z], [b, foot(j), Z], [a, foot(i), Z], under);
        m.quad([b, foot(j) - t, -Z], [a, foot(i) - t, -Z], [a, foot(i), -Z], [b, foot(j), -Z], under);
        m.quad([a, wallTop - t, half], [b, wallTop - t, half], [b, foot(j) - t, Z], [a, foot(i) - t, Z], under);
        m.quad([b, wallTop - t, -half], [a, wallTop - t, -half], [a, foot(i) - t, -Z], [b, foot(j) - t, -Z], under);
        this.beam(
          [a, ridge(i) + 0.02, 0], [b, ridge(i + 1) + 0.02, 0], 0.26, 0.14,
          { ...coat, solid: false, tint: tint.oak, cell: 9 }, 'tb'
        );
      }
      for (const s of [-1, 1]) {
        const x = (s * L) / 2;
        const q: P[] = [
          [x, -0.02, s * half],
          [x, -0.02, -s * half],
          [x, o.rise - 0.04 - sag * 0.25, 0],
        ];
        m.tri(q[0], q[1], q[2], wall);
        for (const z of [-1, 1]) {
          if (o.far) {
            this.beam([x + s * g, -e * slope - 0.12, z * Z], [x + s * g, o.rise - 0.1, 0], 0.09, 0.26, trim, 'tb');
            continue;
          }
          this.beam([x + s * g, -0.1, z * half], [x + s * g, o.rise - 0.1, 0], 0.09, 0.26, trim, 'tb');
          this.beam([x + s * g, -e * slope * 0.5 - 0.1, z * Z], [x + s * g, -0.1, z * half], 0.09, 0.24, trim, 't');
        }
        // A bobbin on the point of it, to keep the thread from slipping off.
        if (o.rise > 2 && !o.far) m.lathe(x + s * (g - 0.1), o.rise - 0.05, 0, [[0, 0.15], [0.34, 0.06], [0.4, 0.17], [0.66, 0.02]], 5, { ...trim, tint: tint.board, cell: 9 }, false);
        const side: Side = o.kind === 'z' ? (s > 0 ? 'n' : 's') : s > 0 ? 'e' : 'w';
        m.at(x, 0, 0, (s * Math.PI) / 2, () => gable?.(side, half * 2, o.rise));
      }
    });
  }

  /* ---------- openings, in a face frame ---------- */
  /** A picture from the atlas, flat on the wall. */
  panel(x: number, y: number, w: number, h: number, name: string, out = 0.03, more: Coat = {}) {
    if (more.glow && this.out(x, y, 0)) {
      if (name !== 'shelf' && name !== 'dark') this.hooks.dark?.(this.m, [[x - w / 2, y, out], [x + w / 2, y, out], [x - w / 2, y + h, out]], name);
      [name, more] = [name === 'shelf' ? name : 'dark', { ...more, glow: 0.05 }];
    }
    this.m.quad(
      [x - w / 2, y, out], [x + w / 2, y, out], [x + w / 2, y + h, out], [x - w / 2, y + h, out], { ...glass, ...more },
      cell(name)
    );
  }
  /** A picture painted on the wall itself, in a face frame. */
  mural(x: number, y: number, h: number, name: string, color: number) {
    const w = h * muralShape(name);
    this.m.quad([x - w / 2, y, 0.025], [x + w / 2, y, 0.025], [x + w / 2, y + h, 0.025], [x - w / 2, y + h, 0.025], { ...glass, tint: color, double: true, foot: 0.3, cell: 2.6 }, cell(name));
  }
  /** Bedding hung out over a pole, in a face frame: `y` is the pole. */
  quilt(x: number, y: number, w: number, h: number, color: number, name = 'ruggreen', out = 0.16) {
    const m = this.m,
      c: Coat = { tex: 'sv-town', tint: color, solid: false, double: true, cell: 9 };
    this.beam([x - w / 2 - 0.16, y, out], [x + w / 2 + 0.16, y, out], 0.07, 0.07, trim);
    for (const s of [-1, 1]) this.beam([x + s * (w / 2 + 0.1), y, 0], [x + s * (w / 2 + 0.1), y, out], 0.06, 0.06, trim, 'tb');
    m.quad([x - w / 2, y - h, out - 0.05], [x + w / 2, y - h + 0.08, out + 0.02], [x + w / 2, y + 0.05, out + 0.05], [x - w / 2, y + 0.05, out + 0.05], c, cell(name));
  }
  /** Red flags on a line from a to b. Both ends are made fast: a ring and a knot, on whatever stands there. */
  pennants(a: P, b: P, sag: number, size = 0.62, knots = [a, b]) {
    const m = this.m,
      len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(3, Math.round(len / 1.05)),
      p = (t: number, dy = 0): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - dy, a[2] + (b[2] - a[2]) * t],
      red: Coat = { tex: 'cloth', double: true, tint: tint.red, solid: false, glow: 0.4, uv: 1.2, cell: 9 },
      go = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    this.cord(a, b, sag, 0.03, { tex: 'rope', tint: 0xa8452f, cell: 9 });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        s = size * (i % 3 === 1 ? 1.25 : 1),
        w = size * 0.42;
      // Each hangs by a loop and has turned its own way, so that they are flags from under the line as well as from beside it.
      m.at(...p(t), go + (i % 2 ? 0.75 : -0.95), () => m.quad([0.05, -s, 0.08], [0.05, -s, 0.08], [w, -0.02, 0], [-w, -0.02, 0], red, [[0.5, 0], [0.5, 0], [1, 1], [0, 1]]));
    }
    for (const q of knots) m.lathe(q[0], q[1] - 0.09, q[2], [[0, 0.05], [0.05, 0.1], [0.14, 0.1], [0.19, 0.05]], 6, drawn({ tex: 'rope', tint: 0xa8452f, solid: false, cell: 9 }), false);
  }
  /** Window with frame and sill. `lit` kinds: lit, home, reader, shop. */
  window(x: number, y: number, w: number, h: number, kind = 'dark', o: { shutters?: boolean; box?: boolean; hood?: boolean; cast?: number } = {}) {
    const m = this.m,
      lit = kind !== 'dark',
      f = 0.1;
    this.panel(x, y, w, h, kind, 0.02, lit ? { glow: 0.92 } : {});
    m.box(x, y + h - 0.02, 0.05, w + 2 * f, 0.14, 0.14, trim, 'n');
    for (const s of [-1, 1]) m.box(x + (s * (w + f)) / 2, y, 0.05, f, h, 0.12, trim, 'ntb');
    m.box(x, y - 0.12, 0.1, w + 0.34, 0.12, 0.24, trim, 'nb');
    if (o.hood) {
      const c: Coat = { tex: 'shingle', tint: tint.roof, solid: false },
        a: P = [x - w / 2 - 0.25, y + h + 0.16, 0.42],
        b: P = [x + w / 2 + 0.25, y + h + 0.16, 0.42],
        d: P = [x + w / 2 + 0.2, y + h + 0.42, 0],
        e: P = [x - w / 2 - 0.2, y + h + 0.42, 0];
      m.quad(a, b, d, e, c);
      m.quad(b, a, e, d, c);
    }
    if (o.box) {
      m.box(
        x, y - 0.34, 0.24, w * 0.94, 0.22, 0.26, { ...trim, tint: tint.rust }, 'nb',
        { tex: 'cloth', double: true, tint: 0x6d6a4a, solid: false }
      );
      m.card(x, y - 0.14, 0.24, w * 0.9, 0.4, 0, { tex: 'grass', tint: 0x7d8258, sway: true });
    }
    if (o.shutters)
      for (const s of [-1, 1]) {
        const k = w / 2;
        this.hooks.leaf(m, x + s * k, y - 0.02, 0.12, s * 2.75, -s * k, h + 0.04, this.shutter, this.r());
      }
    if (lit) {
      this.halo(x, y + h * 0.45, 0.04, 0xffa24e, Math.max(w, h) * 2.4, 0.34);
      if (o.cast) this.light(x, y + h * 0.4, 0.7, 0xff9d4c, o.cast, 0.8);
    }
  }
  /** Round button window. */
  porthole(x: number, y: number, r: number) {
    const m = this.m,
      n = 10,
      uv = cell('button'),
      at = (i: number, k: number, z: number): P => [
        x + Math.cos((i / n) * 2 * Math.PI) * k, y + Math.sin((i / n) * 2 * Math.PI) * k, z
      ];
    const map = (i: number): [number, number] => [
      (uv[0][0] + uv[1][0]) / 2 + (Math.cos((i / n) * 2 * Math.PI) * (uv[1][0] - uv[0][0])) / 2,
      (uv[0][1] + uv[2][1]) / 2 + (Math.sin((i / n) * 2 * Math.PI) * (uv[2][1] - uv[0][1])) / 2,
    ];
    const mid: [number, number] = [(uv[0][0] + uv[1][0]) / 2, (uv[0][1] + uv[2][1]) / 2];
    for (let i = 0; i < n; i++) {
      m.quad(
        [x, y, 0.08], at(i, r, 0.08), at(i + 1, r, 0.08), [x, y, 0.08], { ...glass, glow: 0.7 },
        [mid, map(i), map(i + 1), mid]
      );
      m.quad(
        at(i, r + 0.14, 0), at(i, r, 0.16), at(i + 1, r, 0.16), at(i + 1, r + 0.14, 0),
        { tex: 'iron', tint: tint.brass, solid: false }
      );
    }
    this.halo(x, y, 0.1, 0xffa24e, r * 3.4, 0.32);
  }
  door(x: number, kind = 'door', o: { w?: number; h?: number; step?: boolean; porch?: boolean; y?: number } = {}) {
    const m = this.m,
      w = o.w ?? 1.3,
      h = o.h ?? 2.4,
      y = o.y ?? 0;
    this.panel(x, y, w, h, kind, 0.1);
    for (const s of [-1, 1]) this.beam(
      [x + s * (w / 2 + 0.07), y, 0.08], [x + s * (w / 2 + 0.07), y + h, 0.08], 0.16, 0.18, trim, 'tb'
    );
    this.beam([x - w / 2 - 0.2, y + h + 0.09, 0.09], [x + w / 2 + 0.2, y + h + 0.09, 0.09], 0.2, 0.2, trim);
    if (o.step !== false) m.box(x, y, 0.36, w + 0.5, 0.16, 0.56, { tex: 'slab', tint: tint.pale, cell: 4 }, 'nb');
    if (kind === 'doorlit') this.halo(x, y + h * 0.75, 0.12, 0xffa24e, 1.8, 0.3);
    if (o.porch) {
      // So steep that nobody can stay on it. The storey over it comes out as far as half its depth, and a camera has nowhere to be up there.
      const c: Coat = { tex: 'shingle', tint: tint.roof, solid: 'wood', cell: 4 };
      m.quad(
        [x - w / 2 - 0.5, y + h + 0.32, 0.95], [x + w / 2 + 0.5, y + h + 0.32, 0.95],
        [x + w / 2 + 0.4, y + h + 1.62, 0], [x - w / 2 - 0.4, y + h + 1.62, 0], c
      );
      m.quad(
        [x + w / 2 + 0.5, y + h + 0.24, 0.95], [x - w / 2 - 0.5, y + h + 0.24, 0.95],
        [x - w / 2 - 0.4, y + h + 1.5, 0], [x + w / 2 + 0.4, y + h + 1.5, 0], { ...trim, tint: tint.tar }
      );
      m.box(x, y + h + 0.22, 0.9, w + 1.02, 0.12, 0.1, trim, 'n');
      for (const s of [-1, 1]) this.knee(x + s * (w / 2 + 0.3), y + h + 0.3, 0.8, 0.8, 0.12);
    }
  }
  /** Painted board on two hooks, sticking out from the wall like a flag. */
  sign(x: number, y: number, name: string, w = 1.6, out = 0.25) {
    const m = this.m,
      h = w * 0.27,
      c: Coat = { ...glass, double: true };
    this.beam([x, y + h + 0.16, 0], [x, y + h + 0.16, out + w + 0.1], 0.07, 0.07, drawn({ tex: 'iron', tint: tint.iron, solid: false }));
    for (const [z0, z1, dx] of [
      [out, out + w, 0.035],
      [out + w, out, -0.035],
    ])
      m.quad([x + dx, y, z1], [x + dx, y, z0], [x + dx, y + h, z0], [x + dx, y + h, z1], c, cell(name));
    for (const z of [out + 0.15, out + w - 0.15]) m.bar(
      [x, y + h, z], [x, y + h + 0.16, z], 0.02, drawn({ tex: 'iron', tint: 0x2a241e, solid: false }), 3
    );
  }
  /** Board flat over a shop. */
  fascia(x: number, y: number, name: string, w = 2.6) {
    const h = w * 0.27;
    this.m.box(x, y - 0.04, 0.05, w + 0.1, h + 0.08, 0.14, trim, 'nb');
    this.panel(x, y, w, h, name, 0.13);
  }
  /** Long cloth hung from a pole: town colours. */
  banner(x: number, y: number, name: string, w = 1, h = 2.6, out = 0.35) {
    const m = this.m;
    this.beam([x - w / 2 - 0.15, y, out], [x + w / 2 + 0.15, y, out], 0.07, 0.07, trim);
    for (const s of [-1, 1]) this.beam([x + (s * w) / 2, y, 0], [x + (s * w) / 2, y, out], 0.05, 0.05, trim, 'tb');
    m.quad(
      [x - w / 2, y - h, out + 0.05], [x + w / 2, y - h, out + 0.05], [x + w / 2, y, out], [x - w / 2, y, out],
      { ...glass, double: true }, cell(name)
    );
  }
  /** Striped cloth on a frame. It is a drum skin: land on it and it throws you back. */
  awning(x: number, y: number, w: number, out: number, drop: number, color: number, bounce = true) {
    const m = this.m,
      n = Math.max(3, Math.round(w / 0.9)),
      dye: Coat = { tex: 'cloth', tint: color, solid: bounce ? 'drum' : 'cloth', double: true, uv: 2 };
    for (let i = 0; i < n; i++) {
      const c: Coat = this.dyes ? { ...dye, tint: this.dyes[(i + (color & 7)) % this.dyes.length] } : i % 2 ? { ...dye, tint: 0xd8c8a4 } : dye;
      const a = x - w / 2 + (w * i) / n,
        b = a + w / n,
        mid = (a + b) / 2,
        s = 0.1;
      const top = (q: number, k = 0): P => [q, y - k, 0.05],
        low = (q: number, k = 0): P => [q, y - drop - k, out],
        half = (q: number, k = 0): P => [q, y - drop * 0.42 - k - 0.05, out * 0.5];
      for (const [p, q, kp, kq] of [
        [a, mid, 0, s],
        [mid, b, s, 0],
      ]) {
        m.quad(half(p, kp), half(q, kq), top(q), top(p), c);
        m.quad(low(p, kp * 0.5), low(q, kq * 0.5), half(q, kq), half(p, kp), c);
      }
      m.quad([a, y - drop - 0.2, out + 0.02], [b, y - drop - 0.2, out + 0.02], [b, y - drop + 0.02, out], [a, y - drop + 0.02, out], { ...c, solid: false });
    }
    for (const s of [-1, 1]) {
      const q = x + (s * w) / 2;
      this.beam(
        [q, y - drop - 1.1, 0.03], [q, y - drop - 0.03, out - 0.05], 0.05, 0.05,
        drawn({ tex: 'iron', tint: tint.iron, solid: false }), 'tb'
      );
      this.beam([q, y, 0], [q, y - drop, out], 0.05, 0.05, drawn({ tex: 'iron', tint: tint.iron, solid: false }), 'tb');
    }
    this.beam([x - w / 2, y - drop, out], [x + w / 2, y - drop, out], 0.06, 0.06, trim, 'tb');
  }

  /* ---------- lines and lamps ---------- */
  /** Washing on a line you can swing from. Names are pictures in the cut-out atlas; '' leaves a gap. */
  washing(a: P, b: P, sag: number, items: string[], hold = true) {
    const m = this.m;
    this.cord(a, b, sag, 0.025, { tex: 'rope', tint: tint.rope, cell: 9 }, hold);
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]),
      yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    items.forEach((name, i) => {
      if (!name) return;
      const t = (i + 0.75) / (items.length + 0.5),
        h = HAND * this.pick(1.05, 1.3) * (name === 'socks' ? 0.8 : name.includes('sheet') ? 1.15 : 1),
        w = Math.min(h * shape(name), (len / items.length) * 0.96);
      const y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
      m.at(a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t, yaw + this.pick(-0.06, 0.06), () =>
        m.quad(
          [-w / 2, -h, this.pick(-0.05, 0.08)], [w / 2, -h, this.pick(-0.05, 0.08)], [w / 2, 0.01, 0],
          [-w / 2, 0.01, 0], cloth, cut(name)
        ),
      );
    });
  }
  /** A strip of the cut-out atlas hung along a line: bunting, or pages on strings. */
  strip(a: P, b: P, sag: number, name: string, h: number, n = 4) {
    const m = this.m,
      uv = cut(name),
      p = (t: number, dy: number): P => [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - dy, a[2] + (b[2] - a[2]) * t
      ];
    for (let i = 0; i < n; i++) m.quad(
      p(i / n, h), p((i + 1) / n, h), p((i + 1) / n, 0), p(i / n, 0), cloth, uv
    );
  }
  /** Bell-shaped lamp on `drop` metres of chain. Lights the walls, glows, and swings. `lone: false`: it hangs beside another, and that one throws the light of both. */
  lantern(x: number, y: number, z: number, o: { drop?: number; radius?: number; power?: number; size?: number; color?: number; lone?: boolean } = {}) {
    const m = this.m,
      drop = o.drop ?? 0.3,
      s = (o.size ?? 1) * HAND,
      color = o.color ?? tint.lamp;
    this.hooks.lamp(m, x, y, z, drop, s, this.r() * 9);
    if (o.lone !== false) this.light(x, y - drop - 0.36 * s, z, color, o.radius ?? 7, o.power ?? 1);
    return this.halo(x, y - drop - 0.36 * s, z, color, 2.4 * s, 0.62 * Math.min(1, 0.4 + 0.65 * (o.power ?? 1)));
  }
  /** Iron lamp post: a crochet hook stuck in the deck with a bell on it. */
  lampPost(x: number, y: number, z: number, yaw: number, o: { h?: number; radius?: number; power?: number } = {}) {
    const m = this.m,
      h = o.h ?? 3.3,
      c: Coat = { tex: 'iron', tint: 0x6a6258, solid: false, cell: 9 };
    m.at(x, y, z, yaw, () => {
      m.lathe(0, 0, 0, [[0, 0.26], [0.16, 0.24], [0.24, 0.12], [0.5, 0.07]], 7, { ...c, solid: 'metal' }, false);
      const pts: P[] = [
        [0, 0.4, 0], [0, h - 0.5, 0], [0, h - 0.08, 0.12], [0, h + 0.14, 0.42], [0, h + 0.06, 0.74], [0, h - 0.16, 0.8]
      ];
      m.bar(pts[0], pts[1], 0.075, c, 5, 0.06);
      tube(m, pts.slice(1), 0.057, drawn(c, 1.25), { n: 4 });
      m.hold([0, 0.6, 0], [0, h - 0.4, 0], 'pole');
      this.lantern(0, h - 0.14, 0.8, { drop: 0.12, radius: o.radius ?? 8.5, power: o.power ?? 1.15, size: 1.15 });
    });
  }
  /** Lamp on a wall bracket, in a face frame. */
  wallLamp(x: number, y: number, o: { out?: number; radius?: number; power?: number } = {}) {
    const out = o.out ?? 0.6,
      c = drawn({ tex: 'iron', tint: 0x6a6258, solid: false, cell: 9 }, 1.4);
    this.beam([x, y, 0], [x, y + 0.08, out], 0.05, 0.05, c);
    this.beam([x, y - 0.35, 0], [x, y + 0.04, out * 0.6], 0.04, 0.04, c, 'tb');
    this.lantern(x, y + 0.05, out, { drop: 0.1, radius: o.radius ?? 7, power: o.power ?? 1, size: 0.9 });
  }
  /** String of small bulbs. Real light comes from one lamp in the middle, if any. */
  festoon(a: P, b: P, sag: number, n: number, power = 0.7, glow = 1) {
    const m = this.m;
    this.cord(a, b, sag, 0.018, { tex: 'iron', tint: 0x2f2820, cell: 9 });
    const halo: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - 0.16,
        z = a[2] + (b[2] - a[2]) * t;
      m.lathe(
        x, y - 0.1, z, [[0, 0.03], [0.07, 0.1], [0.16, 0.03]], 3, { tex: 'iron', tint: 0xffe2a4, glow: 1, solid: false, cell: 9 },
        false
      );
      halo.push(this.halo(x, y, z, tint.lamp, 0.95 * glow, 0.5));
    }
    if (power) this.light((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag - 0.2, (a[2] + b[2]) / 2, tint.lamp, 7.5, power);
    return halo;
  }

  /* ---------- decks, rails, stairs ---------- */
  /** Balcony or gangway of boards with joists showing underneath, a pale worn lip and its own knees. */
  deck(x: number, y: number, z: number, w: number, d: number, t = 0.16) {
    this.m.ledge(x, y - t, z, w, t, d, { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2.2 });
    const n = Math.max(1, Math.round(w / 1.6));
    for (let i = 0; i <= n; i++) {
      const q = x - w / 2 + 0.12 + ((w - 0.24) * i) / n;
      this.beam([q, y - t - 0.07, z - d / 2 + 0.05], [q, y - t - 0.07, z + d / 2 - 0.05], 0.12, 0.14, trim, 'n');
    }
  }
  /** Posts and rails along a line of points. You can vault it, not stroll off. */
  rail(pts: P[], h = 0.95, kind: 'wood' | 'rope' | 'lace' = 'wood') {
    const m = this.m;
    // Taller than one can lean on, it's a fence.
    if (h <= 1) h *= HAND;
    for (let i = 1; i < pts.length; i++)
      this.along(pts[i - 1], pts[i], (len) => {
        const n = Math.max(1, Math.round(len / 2.6)),
          dy = pts[i][1] - pts[i - 1][1],
          at = (t: number, y: number): P => [len * t, dy * t + y, 0];
        const c: Coat = kind === 'lace' ? { tex: 'iron', tint: 0x5a534a, solid: false, cell: 9 } : trim;
        for (let k = i > 1 ? 1 : 0; k <= n; k++) {
          const lean = kind === 'rope' ? this.pick(-0.06, 0.06) : 0;
          this.beam(at(k / n, -0.05), [len * (k / n) + lean, dy * (k / n) + h + 0.06, lean], 0.1, 0.1, c, 'b');
        }
        if (kind === 'rope') {
          for (const y of [h * 0.92, h * 0.5]) for (let k = 0; k < n; k++) this.cord(
            at(k / n, y), at((k + 1) / n, y), 0.09, 0.028, { tex: 'rope', tint: tint.rope, cell: 9 }
          );
        } else {
          this.beam(at(0, h), at(1, h), 0.12, 0.08, c, 'tb');
          if (kind === 'lace') m.quad(
            at(0, 0.06), at(1, 0.06), at(1, h - 0.04), at(0, h - 0.04),
            { tex: 'lace', tint: 0x4a443c, solid: false, double: true },
            [[0, 0], [Math.round(len), 0], [Math.round(len), 1], [0, 1]]
          );
          else this.beam(at(0, h * 0.5), at(1, h * 0.5), 0.07, 0.05, c, 'tb');
        }
        this.block(at(0, 0), at(1, 0), h, 'wood');
      });
  }
  /** Invisible thin wall between two points. */
  private block(a: P, b: P, h: number, surface: 'wood') {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    // One clip box per metre and a half follows a slope closely enough.
    const n = Math.abs(b[1] - a[1]) > 0.1 ? Math.ceil(L / 1.5) : 1;
    for (let i = 0; i < n; i++) this.m.clip(
      a[0] + (L * (i + 0.5)) / n, a[1] + ((b[1] - a[1]) * (i + 0.5)) / n, 0, L / n, h, 0.08, surface
    );
  }
  /** Solid stairs climbing along +z from the frame's origin, with worn pale noses. Returns [height, length]. */
  steps(x: number, y: number, z: number, w: number, n: number, rise: number, run: number, coat: Coat, base = 0): [number, number] {
    const m = this.m,
      nose: Coat = { ...coat, tint: 0xcdbd9c, solid: false, cell: 9 };
    for (let i = 0; i < n; i++) {
      const y0 = y + i * rise,
        y1 = y0 + rise,
        z0 = z + i * run,
        z1 = z0 + run,
        l = x - w / 2,
        r = x + w / 2;
      m.quad([r, y0, z0], [l, y0, z0], [l, y1, z0], [r, y1, z0], { ...coat, foot: 0.4, cell: 3 });
      m.quad([l, y1, z1], [r, y1, z1], [r, y1, z0], [l, y1, z0], { ...coat, cell: 3 });
      m.quad([l, y1 + 0.008, z0 + 0.07], [r, y1 + 0.008, z0 + 0.07], [r, y1 + 0.008, z0], [l, y1 + 0.008, z0], nose);
      m.quad([r, base, z1], [r, base, z0], [r, y1, z0], [r, y1, z1], { ...coat, cell: 9 });
      m.quad([l, base, z0], [l, base, z1], [l, y1, z1], [l, y1, z0], { ...coat, cell: 9 });
    }
    return [n * rise, n * run];
  }

  /* ---------- clutter ---------- */
  crate(x: number, y: number, z: number, s = 0.9, yaw = this.pick(-0.3, 0.3)) {
    s *= HAND;
    this.m.at(x, y, z, yaw, () => {
      const c: Coat = { tex: 'sv-town', solid: 'wood', double: true, cell: 9, foot: 0.35 },
        k = s / 2,
        uv = cell('crate');
      for (let i = 0; i < 4; i++) this.m.at(
        0, 0, 0, (i * Math.PI) / 2, () => this.m.quad([-k, 0, k], [k, 0, k], [k, s, k], [-k, s, k], c, uv)
      );
      this.m.quad([-k, s, k], [k, s, k], [k, s, -k], [-k, s, -k], { ...c, tint: 0xf4e8d0 }, uv);
    });
  }
  barrel(x: number, y: number, z: number, h = 1, r = 0.36, color = tint.board) {
    h *= HAND;
    r *= HAND;
    const m = this.m;
    this.stood(
      x, y, z, [[0, r * 0.84], [h * 0.5, r], [h, r * 0.84]], 8,
      { tex: 'plank', tint: color, solid: 'wood', uv: 1.6, foot: 0.3 }
    );
    for (const k of [0.18, 0.8]) m.lathe(
      x, y + h * k, z, [[0, r * 0.955], [0.07, r * 0.97]], 8, { tex: 'iron', tint: tint.iron, solid: false }, false
    );
  }
  pot(x: number, y: number, z: number, h = 0.5, r = 0.2, color = tint.rust, leaf = true) {
    h *= HAND;
    r *= HAND;
    const m = this.m;
    this.stood(
      x, y, z, [[0, r * 0.7], [h * 0.8, r], [h * 0.82, r * 1.14], [h, r * 1.14]], 6,
      { tex: 'sv-wash', tint: color, solid: 'stone', cell: 9 }
    );
    if (leaf) for (const a of [0.3, 1.9]) m.card(
      x, y + h * 0.94, z, r * 3.4, h * this.pick(1, 1.7), a, { tex: 'grass', tint: 0x7f8559, sway: true }
    );
  }
  bucket(x: number, y: number, z: number, r = 0.17) {
    r *= HAND;
    this.m.lathe(x, y, z, [[0, r * 0.8], [r * 1.8, r]], 7, { tex: 'plank', tint: tint.pale, uv: 1, solid: false, foot: 0.4 }, false);
    this.m.lathe(x, y + r * 1.62, z, [[0, r * 0.94], [0.001, 0.01]], 7, { tex: 'iron', tint: 0x3a3a30, solid: false }, false);
  }
  sack(x: number, y: number, z: number, s = 0.5) {
    s *= HAND;
    this.stood(
      x, y, z, [[0, s * 0.42], [s * 0.4, s * 0.56], [s * 0.86, s * 0.4], [s, s * 0.14], [s * 1.18, s * 0.24]], 6,
      { tex: 'cloth', double: true, tint: 0xa8946c, uv: 1, solid: 'cloth', foot: 0.4 }
    );
  }
  boots(x: number, y: number, z: number, yaw = 0) {
    this.m.at(x, y, z, yaw, () => {
      for (const s of [-1, 1]) {
        this.m.box(s * 0.09, 0, s * 0.03, 0.1, 0.1, 0.24, { ...trim, tint: 0x4a3a30 }, 'b');
        this.m.box(s * 0.09, 0.1, s * 0.03 - 0.06, 0.09, 0.16, 0.1, { ...trim, tint: 0x5a4638 }, 'b');
      }
    });
  }
  /** Bobbin with a button on it: the local stool. */
  stool(x: number, y: number, z: number, h = 0.36) {
    this.stood(
      x, y, z, [[0, 0.2], [0.05, 0.2], [0.09, 0.09], [h - 0.1, 0.09], [h - 0.06, 0.24], [h, 0.24]], 7,
      { tex: 'plank', tint: tint.board, uv: 1, solid: 'wood', cell: 9 }
    );
  }
  bench(x: number, y: number, z: number, w: number, yaw = 0, back = true) {
    this.m.at(x, y, z, yaw, () => {
      this.m.box(0, 0.32, 0, w, 0.07, 0.36, { ...oak, tint: tint.board });
      if (back) this.m.box(0, 0.5, -0.19, w, 0.33, 0.05, { ...oak, tint: tint.board });
      for (const s of [-1, 1]) this.m.box(s * (w / 2 - 0.12), 0, -0.02, 0.1, back ? 0.76 : 0.32, 0.34, oak, 'b');
    });
  }
  table(x: number, y: number, z: number, w: number, d: number, yaw = 0, h = 0.8) {
    this.m.at(x, y, z, yaw, () => {
      this.m.box(0, h - 0.08, 0, w, 0.08, d, { ...oak, tint: tint.board });
      for (const a of [-1, 1]) for (const b of [-1, 1]) this.beam(
        [a * (w / 2 - 0.1), 0, b * (d / 2 - 0.1)], [a * (w / 2 - 0.14), h - 0.06, b * (d / 2 - 0.14)], 0.1, 0.1, trim,
        'tb'
      );
    });
  }
  /** Low growth along the foot of a wall or a kerb. */
  tufts(a: P, b: P, n: number, h = 0.4, color = 0x7a7c54) {
    const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const t = (i + this.r()) / n;
      this.m.card(
        a[0] + (b[0] - a[0]) * t, a[1] - 0.02, a[2] + (b[2] - a[2]) * t, this.pick(0.5, 1.1), h * this.pick(0.6, 1.25),
        yaw + this.pick(-0.5, 0.5), { tex: 'grass', tint: color, sway: true, cell: 9 }
      );
    }
  }
  /** Moss and loose thread hanging from an edge, in the current frame. */
  drip(a: P, b: P, h: number, name: 'drip' | 'strands' = 'drip', color = 0xffffff) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(1, Math.round(len / (h * shape(name) * 1.3)));
    for (let i = 0; i < n; i++) {
      const p = (t: number, dy: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dy, a[2] + (b[2] - a[2]) * t];
      this.m.quad(
        p(i / n, h), p((i + 1) / n, h), p((i + 1) / n, 0), p(i / n, 0), { ...cloth, tint: color },
        cut(name)
      );
    }
  }
  /** Down-pipe with collars, bucket at the bottom, in a face frame. */
  pipe(x: number, top: number, out = 0.14, bucket = true) {
    const c: Coat = { tex: 'verdigris', tint: 0x7d8d78, solid: false, cell: 9 };
    this.m.bar([x, 0.35, out], [x, top, out], 0.075, c, 5);
    this.m.bar([x, 0.36, out], [x, 0.2, out + 0.22], 0.08, c, 5);
    for (let y = 1; y < top; y += 1.9) this.m.box(x, y, out, 0.24, 0.09, 0.24, { ...c, tint: 0x5c6a5a }, 'n');
    if (bucket) this.bucket(x, 0, out + 0.36);
  }
}
