// Turns a name into an opening scene: big shapes and one landmark. The plan and the bake do everything else.
// Several candidates are drawn as coarse cells, measured against the scene rules, and the best one wins.
import { BIOME } from './biomes.ts';
import { hash, hashText, noise, rng, type Rng } from './rng.ts';
import { CELL as C, GH, GROW, GW, MATERIALS, bands, cuts, type BiomeId, type Material, type Placed, type Recipe } from './world.ts';

const id = (m: Material) => MATERIALS.indexOf(m) + 1;

class Draft {
  r: Recipe;
  R: Rng;
  s: number;
  next = 1;
  constructor(r: Recipe, s: number) {
    this.r = r;
    this.s = s;
    this.R = rng(s);
  }
  fill(band: number, x: number, y: number, w: number, h: number, m: Material | 0) {
    const g = this.r.mass[band];
    const v = m ? id(m) : 0;
    const x0 = Math.max(0, Math.round(x));
    const x1 = Math.min(GW, Math.round(x + w));
    for (let j = Math.max(0, Math.round(y)); j < Math.min(GH, Math.round(y + h)); j++) if (x1 > x0) g.fill(v, j * GW + x0, j * GW + x1);
  }
  /** A tall mass whose sides step in and out. Pass how far each side may wander. */
  tower(band: number, x: number, w: number, top: number, bottom: number, m: Material, l: number, r: number, cap?: Material) {
    const s = this.s + band * 31 + Math.round(x) * 7;
    let a = 0;
    let b = 0;
    for (let y = Math.round(top); y < bottom; y++) {
      if ((y - Math.round(top)) % 3 === 0) {
        a = Math.round((noise(y * 0.21, 1, s) * 2 - 1) * l);
        b = Math.round((noise(y * 0.21, 9, s) * 2 - 1) * r);
      }
      this.fill(band, x + a, y, w - a + b, 1, m);
    }
    if (cap) this.fill(band, x - 1, top - 1, w + 2, 1, cap);
  }
  /** A mass from the top or bottom edge whose free side follows a stepped profile. */
  land(band: number, x0: number, x1: number, y: number, amp: number, m: Material, up = false, step = 3) {
    const s = this.s + band * 97 + (up ? 13 : 0);
    for (let x = Math.round(x0); x < x1; x++) {
      const q = Math.floor(x / step) * step;
      const h = Math.round(y + (noise(q * 0.16, 4, s) * 2 - 1) * amp + (noise(q * 0.5, 7, s) * 2 - 1) * amp * 0.4);
      if (up) this.fill(band, x, 0, 1, h, m);
      else this.fill(band, x, h, 1, GH - h, m);
    }
  }
  top(band: number, x: number, from = 0) {
    for (let y = Math.max(0, from); y < GH; y++) if (this.r.mass[band][y * GW + Math.max(0, Math.min(GW - 1, Math.round(x)))]) return y;
    return GH;
  }
  piece(kind: string, band: number, x: number, y: number, w: number, h: number) {
    const p: Placed = { id: this.next++, kind, band, x: Math.round(x * C), y: Math.round(y * C), w: Math.round(w), h: Math.round(h), v: hash(this.s, this.next, 55) };
    this.r.pieces.push(p);
    return p;
  }
  /** Hang something from a point on a mass or beam. */
  hang(kind: string, band: number, cx: number, fromY: number, drop: number, w: number, h: number) {
    this.piece(kind, band, cx - w / 2, fromY + drop, w, h);
    if (drop > 0.3)
      this.r.strung.push({ id: this.next++, kind: 'chain', x0: cx * C, y0: fromY * C - 4, z0: band * 10 + 5, x1: cx * C, y1: (fromY + drop) * C + 5, z1: band * 10 + 5, sag: 0, v: hash(this.s, this.next, 56) });
  }
  string(kind: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sag: number) {
    this.r.strung.push({ id: this.next++, kind, x0: x0 * C, y0: y0 * C, z0, x1: x1 * C, y1: y1 * C, z1, sag: sag * C, v: hash(this.s, this.next, 57) });
  }
}

/** A gorge. Cliffs either side, a great gantry with one huge bell, and more bells going away into the haze. */
function bells(d: Draft) {
  const { R } = d;
  const flip = R.chance(0.5);
  const X = (x: number, w = 0) => (flip ? GW - x - w : x);
  const tower = (band: number, x: number, w: number, top: number, bot: number, m: Material, l: number, r: number, cap?: Material) =>
    d.tower(band, X(x, w), w, top, bot, m, flip ? r : l, flip ? l : r, cap);
  // Back: two or three great piers joined by a span, with smaller bells under it.
  const spanY = R.int(13, 20);
  const p1 = R.int(-2, 2);
  const p2 = R.int(27, 32);
  const p3 = R.int(56, 61);
  tower(2, p1, R.int(8, 11), R.int(2, 9), GH, 'rock', 0, 2);
  tower(2, p2, R.int(7, 10), spanY - R.int(4, 9), GH, 'rock', 2, 2, 'timber');
  tower(2, p3, R.int(9, 14), R.int(3, 10), GH, 'rock', 2, 0);
  d.fill(2, 0, spanY, GW, 2, 'timber');
  d.fill(2, X(R.int(14, 18), 5), spanY, 5, 2, 0); // the span is broken somewhere
  for (const x of [R.range(20, 24), R.range(41, 45), R.range(50, 53)]) {
    const w = R.int(4, 8);
    d.hang('bell', 2, X(x), spanY + 2, R.range(0.6, 7), w, Math.round(w * 1.25));
  }
  // Middle: the gantry and its bell.
  const cx = R.range(20, 26);
  const bw = R.int(14, 18);
  const beamY = R.int(3, 7);
  const legL = cx - bw / 2 - R.int(6, 8);
  const legR = cx + bw / 2 + R.int(2, 4);
  tower(1, legL, R.int(4, 6), beamY - 1, GH, 'stone', 1, 1);
  tower(1, legR, R.int(4, 6), beamY - 1, R.int(33, 44), 'stone', 1, 1);
  d.fill(1, X(legL - 3, legR - legL + 13), beamY, legR - legL + 13, 3, 'timber');
  d.hang('bell', 1, X(cx), beamY + 3, R.range(1.5, 4), bw, Math.round(bw * 1.22));
  // Further along: a stack of ledges with a cluster of middling bells.
  const e = R.int(46, 51);
  tower(1, e, R.int(8, 11), R.int(19, 25), GH, 'rock', 2, 2, 'timber');
  const arm = R.int(11, 15);
  tower(1, e + 14, R.int(5, 8), arm - 4, GH, 'stone', 1, 1);
  d.fill(1, X(e - 4, 26), arm, 26, 2, 'timber');
  for (let i = 0; i < 2; i++) {
    const w = R.int(4, 7);
    d.hang('bell', 1, X(e - 1 + i * 11 + R.range(-1, 1)), arm + 2, R.range(0.5, 2 + i * 3), w, Math.round(w * 1.25));
  }
  // Front: dark rock underfoot and a brow overhead, leaving the drop open between them.
  for (let x = 0; x < GW; x++) {
    const u = X(x, 1);
    const lift = Math.max(0, 1 - Math.abs(x - R0(d, 1, 6, 12)) / 13) * 9 + Math.max(0, 1 - Math.abs(x - R0(d, 2, 40, 47)) / 12) * 11;
    const q = Math.floor(x / 3) * 3;
    const y = Math.round(51 - lift + (noise(q * 0.3, 2, d.s) * 2 - 1) * 2.4);
    d.fill(0, u, y, 1, GH - y, 'rock');
    const brow = Math.max(0, 1 - Math.abs(x - R0(d, 3, 33, 38)) / 9) * 9 + Math.max(0, 1 - Math.abs(x - R0(d, 4, 0, 4)) / 8) * 6 + (noise(q * 0.3, 8, d.s) - 0.4) * 3;
    d.fill(0, u, 0, 1, Math.round(brow), 'rock');
  }
  const post = Math.round(legR + 5 + R.int(1, 3));
  tower(0, post, 2, 0, GH, 'timber', 0, 0);
  d.fill(0, X(post - 3, 10), R.int(26, 32), 10, 1, 'timber');
}
const R0 = (d: Draft, salt: number, lo: number, hi: number) => lo + (hash(d.s, salt, 91) / 4294967296) * (hi - lo);

/** Iron and glass on a heavy brick terrace, swallowed from inside. */
function glass(d: Draft) {
  const { R } = d;
  const flip = R.chance(0.5);
  const X = (x: number, w = 0) => (flip ? GW - x - w : x);
  const floor = R.int(35, 38);
  // Back: more houses, paler, on a wall with arches.
  d.land(2, 0, GW, floor - 1, 1.6, 'brick', false, 9);
  for (const x of [R.int(-5, -1), R.int(31, 35), R.int(52, 57)]) {
    const w = R.int(12, 17);
    const h = Math.round(w * R.range(0.72, 0.95));
    const y = d.top(2, X(x, w) + w / 2) - h;
    d.fill(2, X(x, w), y + h, w, 2, 'brick');
    d.piece('dome', 2, X(x, w), y, w, h);
  }
  // Middle: the great house with a dead tree through its roof. Narrow enough that its curve shows in a tall frame.
  const w = R.int(18, 21);
  const h = Math.min(floor - 7, Math.round(w * R.range(1.12, 1.35)));
  const x = R.int(9, 13);
  const chim = x + w + R.int(3, 5);
  d.tower(2, X(chim, 3), 3, R.int(8, 14), floor, 'brick', 0, 0, 'stone');
  d.fill(1, X(x - 3, w + 6), floor, w + 6, GH - floor, 'brick');
  for (let i = 0; i < 3; i++) d.fill(1, X(x + 2 + i * Math.round(w / 3), 4), floor + 5, 4, R.int(8, 12), 0);
  d.piece('tree', 1, X(x + w * 0.4, 8), floor - Math.round(h * 0.98), 8, Math.round(h * 0.98));
  d.piece('dome', 1, X(x, w), floor - h, w, h);
  // A long low glasshouse and a water tower beside it.
  const y2 = floor + R.int(1, 3);
  const x2 = R.int(43, 47);
  d.fill(1, X(x2 - 2, GW), y2, GW, GH, 'brick');
  d.fill(1, X(x2, 13), y2 - R.int(8, 11), 13, 11, 'glass');
  d.fill(1, X(x2 + 1, 11), y2 - R.int(12, 13), 11, 2, 'glass');
  const tx = R.int(60, 63);
  const th = R.int(16, 22);
  d.fill(1, X(tx, 6), y2 - th, 6, th, 'lattice');
  d.piece('tank', 1, X(tx - 0.5, 7), y2 - th - 9, 7, 9);
  // Front: a dark bank, and an iron arcade that frames the view.
  for (let q = 0; q < GW; q++) {
    const k = Math.floor(q / 3) * 3;
    const lift = Math.max(0, 1 - Math.abs(q - R0(d, 1, 3, 8)) / 11) * 8 + Math.max(0, 1 - Math.abs(q - R0(d, 2, 38, 44)) / 11) * 10;
    const y = Math.round(49 - lift + (noise(k * 0.3, 2, d.s) * 2 - 1) * 2);
    d.fill(0, X(q, 1), y, 1, GH - y, 'brick');
  }
  const a = R.int(1, 4);
  const b = x + w + R.int(4, 6);
  for (const p of [a, b, R.int(64, 68)]) d.fill(0, X(p, 2), 0, 2, GH, 'plate');
  const roof = R.int(2, 4);
  d.fill(0, 0, roof, GW, 2, 'lattice');
  d.fill(0, X(x + R.int(1, 5), 11), roof, 11, 2, 0);
  d.fill(0, X(b + 6, 14), 0, 14, roof, 'glass');
}

/** Under a roof of flues: ovens lit from inside, one much bigger than the rest. */
function kilns(d: Draft) {
  const { R } = d;
  const flip = R.chance(0.5);
  const X = (x: number, w = 0) => (flip ? GW - x - w : x);
  const floor = R.int(41, 44);
  // Back: a broken hall wall with stacks beyond it.
  d.land(2, 0, GW, R.int(20, 24), 7, 'brick', false, 6);
  for (const x of [R.int(4, 9), R.int(24, 28), R.int(47, 51), R.int(63, 66)]) d.piece('stack', 2, X(x, 5), R.int(-3, 4), 5, 28);
  for (let i = 0; i < 5; i++) d.fill(2, X(4 + i * 14 + R.int(-2, 2), 5), R.int(25, 28), 5, R.int(7, 11), 0);
  // Middle: a terrace of kilns.
  d.land(1, 0, GW, floor, 1.4, 'brick', false, 8);
  const w = R.int(16, 19);
  const h = Math.round(w * R.range(1.12, 1.28));
  const x = R.int(12, 17);
  d.fill(1, X(x - 1, w + 2), floor, w + 2, GH - floor, 'brick');
  d.piece('kiln', 1, X(x, w), floor - h, w, h);
  d.piece('stack', 1, X(x + w / 2 - 2, 4), floor - h - 24, 4, 25);
  const w2 = R.int(10, 12);
  const h2 = Math.round(w2 * 1.18);
  const x2 = R.int(43, 47);
  const up = R.int(4, 8);
  d.fill(1, X(x2 - 2, w2 + 4), floor - up, w2 + 4, GH, 'stone');
  d.piece('kiln', 1, X(x2, w2), floor - up - h2, w2, h2);
  const x3 = R.int(59, 61);
  d.fill(1, X(x3 - 1, 13), floor + 2, 13, GH, 'brick');
  d.piece('kiln', 1, X(x3, 11), floor + 2 - 13, 11, 13);
  d.fill(1, X(x + w + 2, 9), R.int(22, 27), 9, 2, 'plate');
  d.tower(1, X(x + w + 5, 4), 4, 0, floor, 'pipes', 0, 0);
  // Front: roof, wall and floor, all near black.
  d.land(0, 0, GW, R.int(5, 7), 3.6, 'plate', true, 4);
  for (let q = 0; q < GW; q++) {
    const k = Math.floor(q / 4) * 4;
    const lift = Math.max(0, 1 - Math.abs(q - R0(d, 1, 2, 7)) / 9) * 13 + Math.max(0, 1 - Math.abs(q - R0(d, 2, 36, 41)) / 8) * 12;
    const y = Math.round(51 - lift + (noise(k * 0.3, 2, d.s) * 2 - 1) * 1.6);
    d.fill(0, X(q, 1), y, 1, GH - y, 'stone');
  }
  const wall = R.int(35, 39);
  d.tower(0, X(wall, 5), 5, 0, GH, 'brick', 1, 1);
  d.tower(0, X(0, 4), 4, 0, GH, 'stone', 0, 1);
}

const DRAW: Record<BiomeId, (d: Draft) => void> = { bells, glass, kilns };

export function blank(biome: BiomeId, seed: string): Recipe {
  return {
    biome,
    seed,
    dress: 0,
    mass: bands(),
    reroll: bands(),
    cut: cuts(),
    grow: Array.from({ length: GROW.length * 3 }, () => new Int8Array(GW * GH)),
    pieces: [],
    strung: [],
    gone: [],
    mood: { ...BIOME[biome].mood },
    next: 1000,
  };
}

/** Small changes of light and air, so two worlds from one biome don't share a mood. */
function season(r: Recipe, s: number) {
  const R = rng(hash(s, 404));
  const m = r.mood;
  m.sunX = Math.max(-1, Math.min(1, m.sunX * R.pick([1, 1, -1]) + R.range(-0.25, 0.25)));
  m.sunY = Math.max(0.1, Math.min(1, m.sunY + R.range(-0.2, 0.15)));
  m.foggy = Math.max(0.2, Math.min(0.8, m.foggy + R.range(-0.15, 0.2)));
  m.overgrown = Math.max(0.05, Math.min(1, m.overgrown + R.range(-0.15, 0.2)));
  m.time = R.pick([m.time, m.time, m.time, 2, 0.15, 1.6]);
  if (R.chance(0.22)) m.weather = 'rain';
}

/** Bare ground and a big sky, for people who would rather start from nothing. */
export function plot(biome: BiomeId, seed: string): Recipe {
  const r = blank(biome, seed);
  const s = hashText(seed);
  const d = new Draft(r, s);
  d.land(2, 0, GW, 45, 2, BIOME[biome].main[1], false, 6);
  d.land(1, 0, GW, 47, 1.5, BIOME[biome].main[0], false, 5);
  d.land(0, 0, GW, 51, 1, BIOME[biome].main[0], false, 4);
  r.mood.water = 0;
  return r;
}

export function compose(biome: BiomeId, seed: string): Recipe {
  const h = hashText(biome + '/' + seed);
  let best: Recipe | null = null;
  let top = -1;
  for (let k = 0; k < 8; k++) {
    const r = blank(biome, seed);
    DRAW[biome](new Draft(r, hash(h, k)));
    const s = Math.max(...views(r).map((v) => v.score));
    if (s > top) {
      top = s;
      best = r;
    }
  }
  season(best!, h);
  return best!;
}

export interface View {
  x: number; // px, left edge of a portrait window
  score: number;
  near: number;
  sky: number;
}

/** Measure every portrait-sized window: near-black share, open share, planes and how much the landmark fills. */
export function views(r: Recipe, wide = 24, tall = 51): View[] {
  const cover = [0, 1, 2].map((b) => r.mass[b].map((c) => (c ? 1 : 0)));
  for (const p of r.pieces) {
    const x0 = Math.round(p.x / C);
    const y0 = Math.round(p.y / C);
    const f = p.kind === 'dome' ? 0.25 : p.kind === 'tree' ? 0.2 : 0.72;
    for (let j = 0; j < p.h; j++)
      for (let i = 0; i < p.w; i++) {
        const x = x0 + i;
        const y = y0 + j;
        if (x >= 0 && y >= 0 && x < GW && y < GH) cover[p.band][y * GW + x] = Math.max(cover[p.band][y * GW + x], f);
      }
  }
  const out: View[] = [];
  const top = (GH - tall) >> 1;
  for (let x = 0; x + wide <= GW; x += 2) {
    const share = [0, 0, 0, 0];
    for (let j = top; j < top + tall; j++)
      for (let i = x; i < x + wide; i++) {
        let open = 1;
        for (let b = 0; b < 3; b++) {
          const c = cover[b][j * GW + i];
          share[b] += open * c;
          open *= 1 - c;
        }
        share[3] += open;
      }
    const n = wide * tall;
    const [f, m, b, sky] = share.map((s) => s / n);
    const fit = (v: number, lo: number, hi: number) => (v < lo ? 1 - (lo - v) * 4 : v > hi ? 1 - (v - hi) * 4 : 1);
    const want = r.biome === 'kilns' ? [0.24, 0.42, 0.08, 0.24] : [0.18, 0.36, 0.16, 0.4];
    let hero = 0;
    for (const p of r.pieces) {
      if (p.band > 1 || p.w * p.h < 150) continue;
      const seen = Math.max(0, Math.min(x + wide, p.x / C + p.w) - Math.max(x, p.x / C)) / p.w;
      const off = Math.abs(p.x / C + p.w / 2 - (x + wide / 2)) / wide; // a little off centre is best
      let shown = 0;
      let all = 0;
      for (let j = 0; j < p.h; j++)
        for (let i = 0; i < p.w; i++) {
          const cx = Math.round(p.x / C) + i;
          const cy = Math.round(p.y / C) + j;
          all++;
          if (cx >= x && cx < x + wide && cy >= top && cy < top + tall && !cover[0][cy * GW + cx]) shown++;
        }
      hero = Math.max(hero, seen * (shown / all) * (1 - Math.abs(off - 0.14)) * Math.min(1, (p.w * p.h) / 260));
    }
    out.push({ x: x * C, near: f, sky, score: fit(f, want[0], want[1]) + fit(sky, want[2], want[3]) + fit(m, 0.18, 0.5) * 0.7 + fit(b, 0.08, 0.4) * 0.6 + hero * 2.2 });
  }
  return out;
}

export const bestView = (r: Recipe) => views(r).reduce((a, b) => (b.score > a.score ? b : a));
