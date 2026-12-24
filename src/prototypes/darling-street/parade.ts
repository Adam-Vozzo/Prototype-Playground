import { chance, dress, folding, hangOut, opening, pierced, setOut, shopglass, type Room } from './fit';
import { arched, bays, bullnose, chimney, crest, dutch, glass, hipOver, plate, ROOFS, WALLS } from './kit';
import { ground, inside, roadAt } from './land';
import { Frame, mixHex, type Mesher, type V3 } from './mesher';
import type { Brush, P2 } from './section';
import { M } from './shaders';
import type { RoofKind, Wall } from './town';

/** A row of openings on an upper floor: letters as in `bays` in kit.ts, the floor they stand on, and how tall they are. */
export interface Row { code: string; y?: number; high?: number; panes?: number; trim?: string; dark?: string; from?: number; to?: number }
export interface Front {
  from: number; to: number;
  /** Joinery. */
  c: string;
  /** Where the door is, 0 to 1; -1 for none. */
  door?: number;
  /** `glass` is plate glass over a stall riser; `fold` full-height folding panes; `sash` a wall with sash windows (`code`); `arch` round-headed openings (`code` counts them: a window, d door). */
  kind?: 'glass' | 'fold' | 'sash' | 'arch' | 'roller';
  /** Stall riser. */
  stall?: string;
  top?: number;
  code?: string;
  /** What's to be seen behind the glass. */
  fit?: Fit;
  /** How the front is laid out: `recess` sets the door back between splayed windows, `bay` stands one window forward, `counter` opens a hatch with a ledge, `split` has a pair of doors. */
  form?: 'recess' | 'bay' | 'counter' | 'split';
  /** Coloured leadlight along the top panes. */
  lead?: string;
  /** Glazed tiles under the windows and up the piers: the colour, and a second for a chequer or a stripe. */
  tiles?: [c: string, c2?: string];
  /** Things put out along the front, clear of the way past. */
  goods?: Goods[];
  /** A small sign hanging out over the door, under the awning: words, background, ink. */
  hang?: [text: string, bg: string, fg: string];
}
/** Shops by what's in the window. `cards` is an estate agent's rows of pictures, `papered` one with its blinds down. */
export type Fit = 'books' | 'bread' | 'cafe' | 'clothes' | 'shoes' | 'flowers' | 'bottles' | 'homewares' | 'chemist' | 'glasses' | 'hair' | 'cards' | 'bank' | 'toys' | 'fruit' | 'fish' | 'bar' | 'office' | 'papered';
export type Goods = 'rack' | 'crates' | 'pots' | 'board' | 'bench' | 'stools' | 'buckets' | 'barrel' | 'mat';
export interface Awning {
  /** How far out, how high its underside, and how deep the board along its edge. */
  d: number; y?: number; deep?: number;
  /** The top of it, and its edge. */
  c: string; edge: string;
  /** `flat` box, `lean` sloping iron, `bull` curved iron, `canvas` a striped or plain blind. */
  kind?: 'flat' | 'lean' | 'bull' | 'canvas';
  drop?: number; stripe?: boolean;
  /** Turned posts at the kerb, in this colour. Without them it hangs on rods. */
  posts?: string;
  /** Goes on round the left or right wall this many metres. */
  left?: number; right?: number;
  text?: string; bg?: string; fg?: string;
}
export interface Shop {
  at?: string;
  /** The plan: left end of the front as you face it, right end, then on round the back. No dents, unless the roof is flat. */
  p: P2[];
  /** Height of the walls above the floor, up to the eaves or the foot of the parapet. */
  h: number;
  floor?: number;
  wall?: Wall; wc: string; trim?: string;
  roof?: 'flat' | 'hip'; pitch?: number; rc: string; rk?: RoofKind;
  /** Paint on the side walls, left then right, where it isn't that of the front. */
  sc?: [string?, string?];
  /** Upper floors. `y` is 3.9 for the first unless given. */
  up?: string | Row | (string | Row)[];
  /** Mouldings over the upper windows. */
  heads?: 'flat' | 'tri' | 'arch';
  /** String courses round the front: height, and how far they stand out. */
  bands?: [y: number, out?: number, c?: string][];
  /** Raised piers at both ends of the upper floor. */
  piers?: string;
  quoins?: string;
  par?: { h: number; c?: string; rail?: boolean; ped?: 'arch' | 'tri' | 'curl' | 'dutch' | 'fancy' | 'block'; w?: number; at?: number; tops?: 'urn' | 'ball' | 'pier'; text?: string; ink?: string };
  /** The ground floor, left to right. Missing means one shopfront right across; [] a bare wall. */
  fronts?: Front[];
  /** Wall colour of the ground floor, where it is painted or tiled differently. */
  tile?: string;
  awn?: Awning;
  /** More lettering on the front: text, across 0..1, height, width, letter height, background, ink. */
  names?: [text: string, x: number, y: number, w: number, h: number, bg: string, fg: string][];
  /** Openings on the side walls: [ground floor, first floor, from, to] with from and to in metres along the wall, left to right as you face it. */
  left?: [dn: string, up: string, from?: number, to?: number]; right?: [dn: string, up: string, from?: number, to?: number];
  /** Chimneys: across 0..1, metres back. */
  chim?: [number, number][];
}

/** Turned balusters between a plinth and a coping. */
export function balustrade(m: Mesher, f: Frame, x0: number, x1: number, y: number, h: number, z: number, c: string) {
  m.box(f, x0, y, z - 0.24, x1, y + 0.12, z, c, M.RENDER);
  m.box(f, x0, y + h - 0.14, z - 0.28, x1, y + h, z + 0.05, c, M.RENDER);
  const n = Math.max(2, Math.round((x1 - x0) / 0.32));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; m.rod(f.at(x, y + 0.12, z - 0.12), f.at(x, y + h - 0.14, z - 0.12), 0.085, 0.06, c, 4); }
}
export function urn(m: Mesher, f: Frame, x: number, y: number, z: number, c: string, s = 1) {
  m.box(f, x - 0.16 * s, y, z - 0.16 * s, x + 0.16 * s, y + 0.14 * s, z + 0.16 * s, c, M.RENDER);
  m.rod(f.at(x, y + 0.14 * s, z), f.at(x, y + 0.3 * s, z), 0.06 * s, 0.08 * s, c, 6);
  m.rod(f.at(x, y + 0.3 * s, z), f.at(x, y + 0.62 * s, z), 0.09 * s, 0.24 * s, c, 7);
  m.blob(f.at(x, y + 0.66 * s, z), [0.2 * s, 0.14 * s, 0.2 * s], c, 3, 0, 7);
}
/** Glass in a frame, `nx` panes by `ny`, from corner to corner. */
export function panes(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, c: string, kind: number = M.GLASS, z = 0) {
  m.box(f, x0 - 0.07, y0 - 0.07, z, x1 + 0.07, y1 + 0.07, z + 0.05, c, M.PLAIN, 'b');
  glass(m, f, x0, y0, x1, y1, z + 0.065, kind);
  for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; m.box(f, x - 0.025, y0, z + 0.05, x + 0.025, y1, z + 0.1, c, M.PLAIN, 'btd'); }
  for (let i = 1; i < ny; i++) { const y = y0 + ((y1 - y0) * i) / ny; m.box(f, x0, y - 0.025, z + 0.05, x1, y + 0.025, z + 0.1, c, M.PLAIN, 'b'); }
}

/** The ground floor of a shop, between two points along its front. Give it the brush if it has anything out on the footpath or a sign that hangs. */
export function front(m: Mesher, f: Frame, x0: number, x1: number, o: Omit<Front, 'from' | 'to'>, y = 0, b?: Brush, room: Room = {}) {
  const top = o.top ?? 2.75, w = x1 - x0, kind = o.kind ?? 'glass', r = chance(f, x0);
  let laid = { doors: [] as P2[], clear: [] as P2[] };
  if (kind === 'glass') laid = shopglass(m, f, x0, x1, y, o, room, r);
  else if (kind === 'fold') laid = folding(m, f, x0, x1, y, o, room, r);
  else if (kind === 'roller') {
    m.box(f, x0, y, 0, x1, y + top, 0.05, o.c, M.IRON, 'bd');
  } else if (kind === 'sash') bays(m, f, x0, x1, y, o.code ?? 'wdw', { trim: o.c, door: o.c, panes: 2, sill: mixHex(o.c, '#ffffff', 0.3) });
  else [...(o.code ?? 'ada')].forEach((k, i, all) => {
    const cw = w / all.length, x = x0 + cw * (i + 0.5), W = Math.min(cw * 0.68, 1.9);
    if (k === 'd') arched(m, f, x, y, Math.min(W, 1.4), top, 0.02, o.c, { door: mixHex(o.c, '#201a1a', 0.3) }); else if (k === 'a') arched(m, f, x, y + 0.75, W, top - 0.75, 0.02, o.c, { bars: 2, sill: mixHex(o.c, '#ffffff', 0.35) });
  });
  if (kind === 'sash' || kind === 'arch') { const all = o.code ?? (kind === 'arch' ? 'ada' : 'wdw'), i = all.indexOf('d'), cw = w / all.length; if (o.fit) dress(m, f, x0, x1, y, o, all, r); if (i >= 0) { const q: P2 = [x0 + i * cw + cw / 2 - 0.6, x0 + i * cw + cw / 2 + 0.6]; laid = { doors: [q], clear: [q] }; } }
  if (o.goods) setOut(m, f, x0, x1, o, laid, b, r);
  if (o.hang && b) hangOut(m, f, laid.doors.length ? (laid.doors[0][0] + laid.doors[0][1]) / 2 : (x0 + x1) / 2, y, y + top, o.hang, b, room.over);
}

/** An awning over the footpath from x0 to x1 along a wall. */
export function cover({ chunks, signs, solids }: Brush, f: Frame, x0: number, x1: number, a: Awning) {
  const at = f.at((x0 + x1) / 2, 0, a.d / 2), m = chunks.at(at[0], at[2]), y = a.y ?? 3.05, kind = a.kind ?? 'flat', deep = a.deep ?? 0.42, drop = a.drop ?? (kind === 'canvas' ? 0.85 : kind === 'flat' ? 0.12 : 0.5);
  const under = mixHex(a.edge, '#8b8580', 0.35);
  // Only the camera takes any notice of it: you walk underneath.
  solids.push({ p: [[x0, a.d], [x1, a.d], [x1, 0], [x0, 0]].map(([x, z]): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; }), under: f.at(0, y - 0.3, 0)[1], top: f.at(0, y + deep + drop, 0)[1] });
  if (kind === 'canvas') {
    const tex = a.stripe ? M.STRIPE : M.PLAIN;
    m.poly([f.at(x0, y, a.d), f.at(x1, y, a.d), f.at(x1, y + drop, 0.02), f.at(x0, y + drop, 0.02)], a.c, tex);
    m.poly([f.at(x0, y - 0.3, a.d), f.at(x1, y - 0.3, a.d), f.at(x1, y, a.d), f.at(x0, y, a.d)], a.edge, tex);
  } else {
    if (kind === 'bull') bullnose(m, f, x0, x1, y + deep + drop, 0.02, a.d, drop, a.c, M.IRON);
    else m.poly([f.at(x0, y + deep - 0.03, a.d), f.at(x1, y + deep - 0.03, a.d), f.at(x1, y + deep + drop, 0.02), f.at(x0, y + deep + drop, 0.02)], a.c, M.IRON);
    m.poly([f.at(x1, y + 0.05, a.d), f.at(x0, y + 0.05, a.d), f.at(x0, y + 0.05, 0.02), f.at(x1, y + 0.05, 0.02)], under, M.RENDER);
    m.box(f, x0, y, a.d - 0.05, x1, y + deep, a.d + 0.03, a.edge, M.PLAIN);
    for (const x of [x0, x1 - 0.05]) m.box(f, x, y, 0.02, x + 0.05, y + deep, a.d, a.edge, M.PLAIN);
    if (a.posts) for (let k = 0, n = Math.max(1, Math.round((x1 - x0) / 2.8)); k <= n; k++) {
      const x = x0 + 0.12 + ((x1 - x0 - 0.24) * k) / n, p = f.at(x, 0, a.d - 0.16);
      if (roadAt(p[0], p[2])) continue; // where it runs on past a corner
      m.rod([p[0], ground(p[0], p[2]) - 0.1, p[2]], f.at(x, y + 0.04, a.d - 0.16), 0.065, 0.055, a.posts, 6);
    } else for (let k = 0, n = Math.max(1, Math.round((x1 - x0) / 3)); k < n; k++) {
      const x = x0 + ((x1 - x0) * (k + 0.5)) / n;
      m.rod(f.at(x, y + deep, a.d - 0.12), f.at(x, y + deep + 1.35, 0.02), 0.018, 0.018, '#8d8a86', 3);
    }
  }
  if (a.text) signs.add(f, (x0 + x1) / 2, kind === 'canvas' ? y - 0.27 : y + 0.04, a.d + (kind === 'canvas' ? 0.03 : 0.05), Math.min((x1 - x0) * 0.86, 5), (kind === 'canvas' ? 0.24 : Math.min(deep, 0.6) - 0.07), a.text, a.bg ?? a.edge, a.fg ?? '#f5f1e6');
}

/** A shop with all its trimmings. Returns the frame of its front, so that anything more can be added by hand. */
export function shop(b: Brush, s: Shop): { f: Frame; w: number; m: Mesher; l: Frame; r: Frame } {
  const [a, e] = s.p, n = s.p.length, mid = s.p.reduce((t, q): P2 => [t[0] + q[0] / n, t[1] + q[1] / n], [0, 0] as P2), m = b.chunks.at(...mid);
  const raw = Frame.wall(...a, ...e, 0), w = Math.hypot(e[0] - a[0], e[1] - a[1]), foot = raw.at(w / 2, 0, 0.4), y0 = s.floor ?? ground(foot[0], foot[2]);
  const f = Frame.wall(...a, ...e, y0), wall = WALLS[s.wall ?? 'render'], trim = s.trim ?? '#efe9dc', R = s.p[2], L = s.p[n - 1];
  const r = Frame.wall(...e, ...R, y0), l = Frame.wall(...L, ...a, y0), rl = Math.hypot(R[0] - e[0], R[1] - e[1]), ll = Math.hypot(L[0] - a[0], L[1] - a[1]);
  const lift = s.par && s.roof !== 'hip' ? 0.35 : 0, side = lift ? s.h + 0.35 : s.h;
  // Shopfronts are let into the wall, as far as the plan has room for behind them.
  const fronts = s.fronts ?? [{ from: 0.04, to: 0.96, c: '#3c3f44' } as Front], cuts = fronts.map((q) => {
    const o = opening(q, w); if (!o) return;
    let d = 1; while (d > 0.15 && ![o[0] + 0.02, (o[0] + o[2]) / 2, o[2] - 0.02].every((x) => { const v = raw.at(x, 0, -d - 0.05); return inside(s.p, v[0], v[2]); })) d -= 0.1;
    return d > 0.15 ? { o, d } : undefined;
  }), holes = cuts.flatMap((q) => (q ? [q.o] : []));
  // Walls, from left to right as each is seen from outside.
  s.p.forEach((p, i) => {
    const q = s.p[(i + 1) % n], c = i === 0 ? s.wc : (i === 1 ? s.sc?.[1] : i === n - 1 ? s.sc?.[0] : undefined) ?? (i > 1 && i < n - 1 ? mixHex(s.wc, '#d8cfc0', 0.4) : s.wc), len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const g = Frame.wall(...p, ...q, y0), t = i ? side : s.h;
    pierced(m, g, 0, -3, len, t, 0, c, i && s.wall !== 'brick' && s.wall !== 'stone' ? M.RENDER : wall, i ? [] : holes);
  });
  const roof = ROOFS[s.rk ?? (s.roof === 'hip' ? 'iron' : 'flat')];
  if (s.roof === 'hip') hipOver(m, new Frame(0, 0, 0, 1, 0), s.p, y0 + s.h, s.pitch ?? 0.45, s.par ? 0 : 0.35, s.rc, roof, trim);
  else m.poly(s.p.map(([x, z]): V3 => [x, y0 + s.h + lift - 0.3, z]), s.rc, roof, undefined, [0, 1, 0]);

  // Ground floor
  if (s.tile) { const top = (s.awn?.y ?? 3) + 0.2; pierced(m, f, 0, -0.5, w, top, 0.03, s.tile, M.RENDER, holes); m.box(f, 0, -0.5, 0, w, top, 0.03, s.tile, M.RENDER, 'fbd'); }
  fronts.forEach((q, i) => front(m, f, q.from * w, q.to * w, q, 0, b, { deep: cuts[i]?.d, over: s.awn && [(s.awn.y ?? 3.05) + 0.05, s.awn.d] }));

  // Upper floors
  const rows = (Array.isArray(s.up) ? s.up : s.up ? [s.up] : []).map((q, i): Row => ({ y: 3.9 + i * 3.1, ...(typeof q === 'string' ? { code: q } : q) }));
  for (const q of rows) {
    const x0 = (q.from ?? 0.05) * w, x1 = (q.to ?? 0.95) * w, high = q.high ?? 1.75, t = q.trim ?? trim;
    bays(m, f, x0, x1, q.y!, q.code, { trim: t, door: t, up: true, high, panes: q.panes ?? 1, dark: q.dark, sill: trim });
    if (s.heads) [...q.code].forEach((k, i) => {
      if (k === '.' || k === 'd') return;
      const cw = (x1 - x0) / q.code.length, x = x0 + cw * (i + 0.5), W = Math.min(cw * 0.6, 1.05) / 2 + 0.2, y = q.y! + 0.62 + high + (k === 'a' || k === 'A' ? 0.28 : 0.16);
      if (s.heads === 'flat') m.box(f, x - W, y, 0, x + W, y + 0.13, 0.17, trim, M.PLAIN, 'b');
      else plate(m, f, s.heads === 'tri' ? [[x - W, y], [x + W, y], [x, y + W * 0.55]] : [[x - W, y], [x + W, y], [x + W * 0.7, y + W * 0.42], [x, y + W * 0.6], [x - W * 0.7, y + W * 0.42]], 0, 0.15, trim);
    });
  }
  for (const [y, out = 0.12, c] of s.bands ?? []) m.box(f, 0, y, 0, w, y + 0.16, out, c ?? trim, M.PLAIN, 'b');
  if (s.piers) for (const x of [0.014, w - 0.42]) m.box(f, x, (s.awn?.y ?? 3) + 0.5, 0, x + 0.406, s.h, 0.1, s.piers, M.RENDER, 'bd');
  if (s.quoins) for (let y = 0.2, k = 0; y < s.h - 0.3; y += 0.36, k++) for (const right of [false, true]) { const q = k % 2 ? 0.3 : 0.48; m.box(f, right ? w - q : 0.014, y, 0, right ? w - 0.014 : q, y + 0.32, 0.05, s.quoins, M.RENDER, 'b'); }

  if (s.par) {
    const p = s.par, c = p.c ?? s.wc, top = s.h + p.h, x = (p.at ?? 0.5) * w, W = p.w ?? w * 0.42;
    // Nothing here lies in the plane of a side wall, which goes a little way up behind it.
    m.box(f, 0, s.h - 0.12, 0, w, s.h + 0.1, 0.24, trim, M.PLAIN, 'b'); // cornice
    m.box(f, 0, s.h - 0.28, 0, w, s.h - 0.12, 0.14, trim, M.PLAIN, 'bt');
    if (p.rail) balustrade(m, f, 0.4, w - 0.4, s.h + 0.1, p.h - 0.1, 0.02, c);
    else {
      m.box(f, 0, s.h + 0.1, -0.24, w, top, 0, c, wall, 'dlr'); if (top > side) m.box(f, 0, side, -0.24, w, top, 0, c, wall, 'fbtd');
      m.box(f, 0, Math.max(top, side), -0.3, w, Math.max(top, side) + 0.11, 0.07, trim, M.PLAIN);
    }
    if (p.rail || p.tops) for (const q of [0.24, w - 0.24]) {
      m.box(f, q - 0.2, s.h + 0.1, -0.27, q + 0.2, top + 0.13, 0.04, c, M.RENDER);
      if (p.tops === 'urn') urn(m, f, q, top + 0.13, -0.12, trim); else if (p.tops === 'ball') m.blob(f.at(q, top + 0.35, -0.12), [0.2, 0.22, 0.2], trim, 1, 0, 8);
      else if (p.tops) m.box(f, q - 0.22, top + 0.13, -0.32, q + 0.22, top + 0.25, 0.1, trim, M.PLAIN);
    }
    if (p.ped === 'dutch' || p.ped === 'fancy') dutch(m, f, x, s.h + 0.1, W, p.h + W * 0.42, 0.03, c, trim, p.ped === 'fancy');
    else if (p.ped === 'block') { m.box(f, x - W / 2, s.h + 0.1, -0.28, x + W / 2, top + 0.5, 0.06, c, M.RENDER, 'd'); m.box(f, x - W / 2 - 0.07, top + 0.5, -0.34, x + W / 2 + 0.07, top + 0.62, 0.13, trim, M.PLAIN); }
    else if (p.ped) crest(m, f, x, top + 0.08, W, p.ped, c, trim);
    if (p.text) b.signs.add(f, x, s.h + 0.1 + (p.h - 0.1) * 0.22, p.ped === 'block' ? 0.08 : 0.06, Math.min(W * 0.9, 4.6), Math.max(0.24, p.h * 0.5), p.text, c, p.ink ?? '#4a4540');
  } else if (s.roof !== 'hip') { m.box(f, 0, s.h - 0.06, 0, w, s.h + 0.08, 0.08, trim, M.PLAIN, 'b'); m.box(f, 0, s.h, -0.2, w, s.h + 0.08, 0, trim, M.PLAIN, 'fd'); }

  for (const [q, len, o] of [[l, ll, s.left], [r, rl, s.right]] as const) if (o) {
    const [dn, up, from = 0.3, to = len - 0.3] = o, k = { trim, door: s.fronts?.[0]?.c ?? '#3c3f44', dark: s.fronts?.[0]?.c, panes: 1, sill: trim };
    const slope = (x: number) => { const p = q.at(x, 0, 0.5); return Math.max(-0.4, ground(p[0], p[2]) - y0); };
    if (dn) bays(m, q, from, to, 0, dn, { ...k, lift: slope });
    if (up) bays(m, q, from, to, rows[0]?.y ?? 3.9, up, { ...k, up: true, high: rows[0]?.high ?? 1.75 });
  }
  if (s.awn) {
    cover(b, f, -(s.awn.left ? s.awn.d : 0), w + (s.awn.right ? s.awn.d : 0), s.awn);
    const { text: _, left, right, ...plain } = s.awn;
    if (left) cover(b, l, Math.max(0, ll - left), ll, plain);
    if (right) cover(b, r, 0, Math.min(rl, right), plain);
  }
  for (const [text, x, y, W, H, bg, fg] of s.names ?? []) b.signs.add(f, x * w, y, 0.1, W, H, text, bg, fg);
  for (const [x, z] of s.chim ?? []) chimney(m, f, x * w, -z, s.h - 0.2, s.h + (s.par?.h ?? 0) + 1.5, mixHex(s.wc, '#b06a4e', 0.5), M.BRICK);
  b.solids.push({ p: s.p, top: y0 + s.h });
  return { f, w, m, l, r };
}
/** The label for a shop, for a part's `marks`. */
export const mark = ({ at, p: [a, e] }: Shop) => ({ x: (a[0] + e[0]) / 2, z: (a[1] + e[1]) / 2, at: at ?? '' });
/** Its plan, for a part's `plans`. */
export const plan = ({ p, rc }: Shop) => ({ p, c: rc });
