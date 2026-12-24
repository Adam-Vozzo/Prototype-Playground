import * as THREE from 'three';
import { among, away, ground, heir, inside, joined } from './land';
import { Frame, Mesher, mixHex, rng, type V3 } from './mesher';
import { M } from './shaders';
import { corner, FACES, WHOLE } from './fronts';
import { arched, awning, balcony, bays, chimney, crest, door, dormer, gable, glass, hip, hood, PLINTH, railing, ROOFS, sash, shopfront, skillion, STOREY, turn, verandah, WALLS, wing, type RoofSpec } from './kit';
import type { Signs } from './signs';
import { TOWN, type Job, type P2, type Section } from './section';
import type { Block, House, Special } from './town';

/** Something you can't walk through, and how high it stands. */
/** Something to walk round. One with an `under` stands clear of the ground there, and can be walked beneath. */
export interface Solid { p: [number, number][]; top: number; under?: number }
export interface Label { x: number; z: number; at: string }

/** Splits the town into tiles so whatever is behind you isn't drawn. */
export class Chunks {
  private cells = new Map<string, Mesher>();
  at(x: number, z: number): Mesher {
    const k = `${Math.floor(x / 56)},${Math.floor(z / 56)}`;
    let m = this.cells.get(k);
    if (!m) this.cells.set(k, (m = new Mesher()));
    return m;
  }
  *all() { yield* this.cells.values(); }
}

const footprint = (h: House): [number, number][] => {
  const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
  return corner(l, h.d, h.cut).map(([x, z]): [number, number] => [ax + ux * x - uz * z, az + uz * x + ux * z]);
};
const drawn = new WeakMap<Section, P2[][]>();
/** The outline of every house in a section, in step with its `houses`. */
export function prints(s: Section): P2[][] {
  let p = drawn.get(s);
  if (!p) drawn.set(s, (p = s.houses.map(footprint)));
  return p;
}
/** Fronts that hide the roof behind a gable or parapet of their own. */
const SHAPED = new Set<Special>(['scroll', 'glazed', 'halfround', 'darkglass']);
const roofed = new WeakMap<Section, ReturnType<typeof among>>();
export const covered = (x: number, z: number, self?: P2[]) => joined.some((s) => {
  let under = roofed.get(s);
  if (!under) roofed.set(s, (under = among([...prints(s), ...s.blocks.filter((b) => !b.awning).map((b) => b.p)])));
  return under(x, z, self);
});

// ── A house ─────────────────────────────────────────────────────────────────
function numberOf(at?: string) {
  return at?.match(/^(\d+[A-Z]?)/)?.[1];
}

/** `next` are the outlines of its neighbours that are already up. */
function house(m: Mesher, h: House, i: number, signs: Signs, P: P2[], next: P2[][]): Solid {
  const [ax, az, bx, bz] = h.f, w = Math.hypot(bx - ax, bz - az), d = h.d, r = rng(i * 7919 + 13);
  const probe = Frame.wall(ax, az, bx, bz, 0), g = (x: number, z: number) => { const p = probe.at(x, 0, z); return ground(p[0], p[2]); };
  const front = [0, 0.25, 0.5, 0.75, 1].map((t) => g(w * t, 0.4)), all = [...front, g(0, -d), g(w, -d), g(0, -d / 2), g(w, -d / 2)];
  const shop = !!h.shop, base = h.floor ?? Math.max(...front) + (shop ? 0.06 : h.plain ? 0.1 : 0.28);
  const f = Frame.wall(ax, az, bx, bz, base), lo = Math.min(...all) - base - 0.35;
  const storeys = h.s > 5 ? 1 : h.s, eave = h.eave ?? (h.s > 5 ? h.s : h.s * STOREY + (h.plain ? -0.2 : 0.25));
  const trim = h.trim ?? '#f1ebdc', wk = WALLS[h.wall];
  // The raised verandahs along Colgate Avenue are as solid as the houses behind them.
  const apron = h.special === 'row' ? corner(w, d + 1.9).map(([x, z]): [number, number] => { const p = f.at(x, 0, z + 1.9); return [p[0], p[2]]; }) : P;
  const out = (p: V3): Solid => ({ p: apron, top: p[1] });
  const site = { m, f, h, w, d, lo, eave, signs, trim, pitch: 0, g: (x: number, z: number) => g(x, z) - base };
  const whole = h.special && WHOLE[h.special];
  if (whole) return out(f.at(0, whole(site), 0));

  // Where next door was traced a hand's width over this one, its wall is the one you see.
  const over = (x: number, way: 1 | -1) => { for (let t = 0.25; t > 0; t -= 0.025) { const p = f.at(x + way * (t - 0.012), 0, -0.15); if (next.some((q) => inside(q, p[0], p[2]))) return t; } return 0; };
  m.box(f, over(0, 1), lo, -d, w - over(w, -1), eave, 0, h.wc, wk, 'td');
  const known = !!(h.special || h.dn);
  if (!h.plain) m.box(f, -0.05, lo, -d - 0.04, w + 0.05, shop ? 0.02 : -0.02, known || i % 2 ? 0.06 : 0.074, known ? mixHex(h.wc, '#8f7f6a', 0.22) : PLINTH, known && h.wall !== 'stone' ? M.RENDER : M.STONE, 'd');

  // Roof
  const spec: RoofSpec = { c: h.rc, kind: ROOFS[h.rk], trim, wall: h.wc, wallKind: wk, over: h.par || h.folds ? 0.02 : h.plain ? 0.2 : 0.32, side: h.special && SHAPED.has(h.special) ? -0.02 : h.wall === 'board' || h.roof === 'gableF' ? 0.22 : 0.06 };
  const folds = h.folds ?? 1, across = h.roof === 'gable', long = across ? d : h.roof === 'gableF' ? w / folds : Math.min(w, d);
  const pitch = h.pitch ?? (h.rk === 'iron' ? Math.min(0.62, 2.9 / (long / 2)) : Math.min(0.72, 3.2 / (long / 2)));
  let top: (x: number, z: number) => number;
  if (h.roof === 'gable') top = gable(m, f, w, d, eave, pitch, spec);
  else if (h.roof === 'gableF') {
    const b = w / folds, tops = Array.from({ length: folds }, (_, k) => { const o = f.at(b * k, 0, 0); return gable(m, turn(new Frame(o[0], o[1], o[2], f.ux, f.uz), b), d, b, eave, pitch, spec); });
    top = (x, z) => { const k = Math.min(folds - 1, Math.max(0, Math.floor(x / b))); return tops[k](-z, x - b * (k + 1)); };
  }
  else if (h.roof === 'hip' || h.roof === 'hipF') {
    if (w >= d && h.roof === 'hip') top = hip(m, f, w, d, eave, pitch, spec);
    else if (d >= w) { const t = hip(m, turn(f, w), d, w, eave, pitch, spec); top = (x, z) => t(-z, x - w); }
    else top = hip(m, f, w, d, eave, pitch, spec);
  } else if (h.roof === 'skillion') top = skillion(m, f, w, d, eave, Math.min(0.16, 1.4 / d), spec);
  else {
    m.poly([f.at(0, eave - 0.05, 0), f.at(w, eave - 0.05, 0), f.at(w, eave - 0.05, -d), f.at(0, eave - 0.05, -d)], h.rc, M.RENDER);
    const e = 0.28, c = h.plain ? h.wc : trim;
    m.box(f, -0.04, eave - 0.05, -0.18, w + 0.04, eave + e, 0.04, c, M.RENDER);
    m.box(f, -0.04, eave - 0.05, -d - 0.04, w + 0.04, eave + e, -d + 0.18, c, M.RENDER);
    m.box(f, -0.04, eave - 0.05, -d, 0.18, eave + e, 0, c, M.RENDER);
    m.box(f, w - 0.18, eave - 0.05, -d, w + 0.04, eave + e, 0, c, M.RENDER);
    top = () => eave;
  }
  if (h.par) {
    const y = eave + h.par, k = h.roof === 'skillion' ? Math.max(y, top(0, 0) + 0.35) : y;
    m.box(f, 0, eave - 0.02, -0.24, w, k, 0.02, h.wc, wk, 'd');
    m.box(f, -0.08, k - 0.06, -0.3, w + 0.08, k + 0.09, 0.14, trim, M.PLAIN);
    m.box(f, -0.04, eave - 0.1, 0, w + 0.04, eave + 0.04, 0.12, trim, M.PLAIN);
    for (const x of [0.02, w - 0.42]) m.box(f, x, k, -0.28, x + 0.4, k + 0.32, 0.1, trim, M.PLAIN);
    if (h.ped) crest(m, f, w / 2, k + 0.04, w * (h.ped === 'curl' ? 0.42 : 0.5), h.ped, h.wing ?? h.wc, trim);
    else if (h.wall !== 'brick' && w < 8) m.blob(f.at(w / 2, k + 0.12, -0.1), [w * 0.17, 0.42, 0.1], trim, 2, 0, 10);
  }
  if (h.solar) {
    const z0 = h.roof === 'gable' ? -d * 0.62 : -d * 0.3, z1 = h.roof === 'gable' ? -d * 0.86 : -d * 0.62;
    const flat = h.roof === 'gable' || h.roof === 'skillion';
    const xs = flat ? [w * 0.18, w * 0.82] : [w * 0.58, w * 0.88];
    const q = [[xs[1], z1], [xs[0], z1], [xs[0], z0], [xs[1], z0]].map(([x, z]) => f.at(x, top(x, z) + 0.1, z));
    m.poly(flat ? q : [q[2], q[1], q[0], q[3]].reverse(), '#33405c', M.SLATE);
  }
  for (const [cx, cz] of h.chim ?? []) {
    const x = 0.32 + cx * (w - 0.64), z = -0.5 - cz * (d - 1), t = top(x, z);
    chimney(m, f, x, z, Math.min(t, eave) - 0.1, top(w / 2, -d / 2) + 0.75, h.wall === 'render' ? mixHex(h.wc, '#c9a98c', 0.35) : h.wall === 'stone' ? '#ddd0b4' : '#ad6350', h.wall === 'render' || h.wall === 'stone' ? M.RENDER : M.BRICK);
  }
  if (h.dorm && h.roof === 'gable') for (let k = 0; k < h.dorm; k++) {
    const x = (w * (k + 0.5)) / h.dorm, z = -d * 0.16;
    dormer(m, f, x, z, -d * 0.42, top(x, z), { ...spec, trim }, h.big ? 2.2 : undefined);
  }

  // Fronts that have been looked at get exactly the openings they have.
  const wings = (h.gab ?? []).map((q) => [q, wing(m, f, lo, eave, q, spec, h.wc, wk)] as const), deck = h.deck, up = deck?.y ?? STOREY;
  const face = h.face ?? h.stone;
  if (face) m.box(f, 0, lo, 0, w, eave, 0.03, face, h.stone ? M.STONE : M.RENDER, 'b');
  if (h.hood) hood(m, f, w, 2.95, h.hood.d, h.hood.c, h.dark ?? trim);
  if (deck) balcony(m, f, [[0.03, 0], [w - 0.03, 0]], {
    d: deck.d, y: up, iron: deck.c, edge: deck.c, post: deck.post, rail: deck.rail === 'board' ? M.BOARD : M.BARS, railc: deck.railc, timber: true, every: deck.every, foot: deck.foot ? lo : undefined, fascia: h.sign ? 0.5 : 0.26,
    roof: deck.roof ? { c: deck.roof, kind: M.IRON, y: eave - 0.04, drop: 0.42, over: 0.2 } : undefined,
  });
  const coded = () => {
    const o = { trim, door: h.door ?? '#4a4d52', dark: h.dark, hood: h.wall === 'render' && !h.ver && !h.plain, z: face ? 0.03 : 0 };
    for (const [q, F] of wings) if (q.dn) bays(m, F, 0.1, q.w - 0.1, 0, q.dn, { ...o, hood: false });
    bays(m, f, 0.12, w - 0.12, 0, h.dn!, { ...o, lift: h.plain ? (x) => Math.max(-0.3, g(x, 0.4) - base) : undefined });
    if (h.up) bays(m, f, 0.12, w - 0.12, up, h.up, { ...o, up: true, panes: 2, high: h.ver?.bal || deck ? 1.75 : undefined });
    if (h.arch) arched(m, f, h.arch, Math.max(-0.3, g(h.arch, 0.4) - base), 1.05, 2.45, 0.01, mixHex(h.wc, '#6b5a44', 0.4), { door: '#4a4743' });
  };

  // Windows on any side that isn't hard against a neighbour.
  const rise = (eave - 0.25) / storeys;
  const side = (sf: Frame, len: number, blank: number, paint?: string) => {
    if (paint) m.box(sf, 0.02, lo, 0, len, eave, 0.02, paint, M.RENDER, 'bdt');
    const mid = sf.at(len / 2, 0, 0.9), q = sf.at(len * 0.2, 0, 0.9), e = sf.at(len * 0.8, 0, 0.9);
    if ([mid, q, e].filter((p) => covered(p[0], p[2], P)).length > 1) return;
    const n = Math.max(1, Math.floor(len / 3.1));
    for (let s = 0; s < storeys; s++)
      for (let k = 0; k < n; k++) {
        const x = (len * (k + 0.5)) / n, p = sf.at(x, 0, 0.5), y = s * Math.min(rise, STOREY) + 1;
        if (r() < blank || covered(p[0], p[2], P) || ground(p[0], p[2]) > base + y - 0.4) continue;
        sash(m, sf, x, y, 0.85 + r() * 0.25, 1.35, 0, trim, { shutters: r() < 0.12 ? mixHex(h.rc, '#4a5a58', 0.5) : undefined });
      }
  };
  const rf = turn(f, w), bo = f.at(w, 0, -d), lf0 = f.at(0, 0, -d);
  const back = new Frame(bo[0], bo[1], bo[2], -f.ux, -f.uz), left = new Frame(lf0[0], lf0[1], lf0[2], -f.uz, f.ux);
  side(rf, d, h.blank ? 2 : 0.35, h.sc?.[1]);
  side(left, d, h.blank || h.special === 'pacific' || h.special === 'trellis' || h.special === 'watchhouse' ? 2 : 0.35, h.sc?.[0]);
  side(back, w, h.blank ? 2 : 0.2);
  for (const [q, x, y] of h.lone ?? []) sash(m, q ? rf : left, x, y, 0.95, 0.95, 0, h.dark ?? trim, { panes: 1 });
  // A steep roof has a room in it, lit from the gable ends.
  if (h.pitch && h.roof === 'gableF') arched(m, f, w / 2, eave + 0.45, 0.8, 1.35, 0.02, trim);
  if (h.pitch && h.roof === 'gable' && h.pitch * d > 3) for (const q of [rf, left]) sash(m, q, d / 2, eave + 0.3, 0.6, 0.95, 0.02, trim, { panes: 2 });
  if (h.plain) { side(f, w, h.dn ? 2 : 0.3); if (h.dn) coded(); return out(f.at(0, eave, 0)); }

  // Front
  const n = h.n ?? 2, num = numberOf(h.at), dc = h.door ?? '#4a5a58', one = h.special && FACES[h.special];
  if (one) one({ ...site, pitch });
  else if (h.dn) {
    if (h.ver) verandah(m, f, w, h, lo, eave);
    coded();
    const at = h.dn.search('d') + 1;
    if (num && at) signs.add(f, Math.max(0.3, (w * (at - 0.5)) / h.dn.length - 0.8), 1.62, 0.02, 0.32, 0.21, num, '#f6f1e4', '#33424a', true);
  } else if (h.special === 'watchhouse') watchHouse(m, f, w, d, lo, signs);
  else if (h.special === 'cottage177') cottage177(m, f, w, h, signs);
  else if (h.special === 'warehouse') {
    const by = w / 3;
    for (let k = 0; k < 3; k++) {
      const x = by * (k + 0.5);
      if (k === 1) {
        m.box(f, x - 1.5, lo, 0, x + 1.5, 3.1, 0.08, '#5b6a73', M.BOARD, 'bd');
        m.box(f, x - 1.65, 3.1, 0, x + 1.65, 3.35, 0.14, trim, M.PLAIN, 'b');
      } else {
        m.box(f, x - 1.36, 0.9, 0, x + 1.36, 3.35, 0.06, trim, M.PLAIN, 'b');
        glass(m, f, x - 1.28, 0.98, x + 1.28, 3.27, 0.075, M.SHOP);
        for (let j = 1; j < 5; j++) m.box(f, x - 1.28 + j * 0.512 - 0.02, 0.98, 0.06, x - 1.28 + j * 0.512 + 0.02, 3.27, 0.1, '#4c555b', M.PLAIN, 'btd');
        for (const y of [1.55, 2.12, 2.7]) m.box(f, x - 1.28, y - 0.02, 0.06, x + 1.28, y + 0.02, 0.1, '#4c555b', M.PLAIN, 'b');
      }
    }
    for (let k = 0; k <= 3; k++) m.box(f, Math.min(k * by, w - 0.5), lo, 0, Math.min(k * by, w - 0.5) + 0.5, eave, 0.14, h.wc, M.BRICK, 'bd');
    signs.add(f, w / 2, 4.05, 0.16, 5.4, 0.72, h.sign!, '#ddd6c4', '#3b4850');
  } else if (h.modern) {
    const dark = '#4b5257', dx = w * (r() < 0.5 ? 0.2 : 0.8), gx0 = dx < w / 2 ? w * 0.36 : 0.35, gx1 = dx < w / 2 ? w - 0.35 : w * 0.64;
    m.box(f, dx - 0.75, lo, 0, dx + 0.75, eave - 0.2, 0.05, '#c69a6b', M.PALING, 'bd');
    door(m, f, dx, 0, 0.05, dc, dark);
    m.box(f, dx - 0.95, 2.72, 0, dx + 0.95, 2.86, 0.9, dark, M.PLAIN, 'b');
    for (let s = 0; s < storeys; s++) {
      const y = s * STOREY + (s ? 0.25 : 0.5), t = s * STOREY + 2.5;
      m.box(f, gx0 - 0.08, y - 0.08, 0, gx1 + 0.08, t + 0.08, 0.07, dark, M.PLAIN, 'b');
      const c = Math.max(1, Math.round((gx1 - gx0) / 1.3));
      for (let k = 0; k < c; k++) glass(m, f, gx0 + ((gx1 - gx0) * k) / c + 0.03, y, gx0 + ((gx1 - gx0) * (k + 1)) / c - 0.03, t, 0.085);
      if (s) for (let x = gx0; x <= gx1 + 0.01; x += (gx1 - gx0) / 8) m.box(f, x - 0.015, y - 0.05, 0.3, x + 0.015, y + 0.95, 0.33, dark, M.PLAIN, 'td');
      if (s) m.box(f, gx0 - 0.05, y + 0.93, 0.28, gx1 + 0.05, y + 0.99, 0.35, dark, M.PLAIN);
      if (s) m.box(f, gx0 - 0.05, y - 0.14, 0, gx1 + 0.05, y - 0.05, 0.36, trim, M.PLAIN, 'b');
    }
    if (num) signs.add(f, dx + (dx < w / 2 ? 0.8 : -0.8), 1.5, 0.08, 0.34, 0.22, num, dark, '#f7f1df', true);
  } else {
    const right = r() < 0.5, cells = Math.max(2, n), cw = w / cells, dk = right ? cells - 1 : 0;
    // Pairs of terraces mirror each other; the survey's chimneys show which side the hall is on.
    const hallX = cw * (dk + 0.5) + (n === 2 ? (right ? 0.28 : -0.28) * Math.min(1, cw - 1.6) : 0);
    if (h.ver) verandah(m, f, w, h, lo, eave);
    if (h.awn) awning(m, f, w, h, signs);
    if (shop) {
      shopfront(m, f, 0.28, w - 0.28, 0, 0.02, h.shop!, 2.7, right ? 0.75 : 0.3);
      if (h.sign && !h.awn) signs.add(f, w / 2, deck ? up - 0.46 : 2.98, deck ? deck.d + 0.05 : 0.12, Math.min(w * 0.8, 4.6), 0.42, h.sign, h.shop!, '#f7f1df');
    } else {
      door(m, f, hallX, 0, 0, dc, trim);
      for (let k = 0; k < cells; k++) if (k !== dk) {
        const x = cw * (k + 0.5) + (n === 2 ? (right ? -0.1 : 0.1) : 0), wide = Math.min(cw * 0.52, 1.15);
        sash(m, f, x, 0.62, wide, 1.85, 0, trim, { panes: h.wall === 'board' || h.wall === 'stone' ? 2 : 1, hood: h.wall === 'render' && !h.ver, box: !h.ver && r() < 0.4, shutters: h.wall === 'board' && !h.ver && r() < 0.3 && cw > 2.6 ? dc : undefined });
      }
      if (h.sign && h.ver) signs.add(f, w * 0.3, 2.42, h.ver.d + 0.02, Math.min(w * 0.42, 3), 0.36, h.sign, '#3a3230', '#f7f1df');
    }
    if (num) {
      const x = shop ? w - 0.42 : hallX + (right ? -0.72 : 0.72);
      signs.add(f, x, shop ? 2.2 : 1.62, shop ? 0.14 : 0.02, 0.32, 0.21, num, '#f6f1e4', '#33424a', true);
    }
    if (h.up) bays(m, f, 0.12, w - 0.12, up, h.up, { trim, door: dc, dark: h.dark, up: true, hood: h.wall === 'render' && !deck, high: deck ? 1.75 : undefined });
    else for (let s = 1; s < storeys; s++)
      for (let k = 0; k < n; k++) {
        const x = (w * (k + 0.5)) / n, y = s * STOREY;
        if (h.ver?.bal) sash(m, f, x, y + 0.08, Math.min(w / n - 0.7, 1), 2.1, 0, trim, { panes: 2 });
        else sash(m, f, x, y + 0.7, Math.min(w / n - 0.6, 1.02), 1.65, 0, trim, { hood: h.wall !== 'board', panes: h.wall === 'stone' ? 2 : 1, box: r() < 0.18 });
      }
    if (storeys > 1 && !h.ver?.bal && h.wall !== 'board') m.box(f, 0, STOREY + 0.18, 0, w, STOREY + 0.34, 0.07, trim, M.PLAIN, 'b');
    if (storeys === 1 && h.roof === 'gableF') m.box(f, w / 2 - 0.3, eave + 0.5, 0, w / 2 + 0.3, eave + 1.05, 0.06, trim, M.BOARD, 'b');
  }
  return out(f.at(0, eave, 0));
}

// ── The ones with photographs ───────────────────────────────────────────────
/**
 * Balmain Watch House, 1854, set at 45 degrees to the street behind its own front garden: limewashed below, brown
 * sandstone above, and a butter-yellow verandah that runs on past the corner over the later side wing.
 */
function watchHouse(m: Mesher, f: Frame, w: number, d: number, lo: number, signs: Signs) {
  const cut = '#ead9b6', lime = '#e8e0cd', dark = '#3b3833', post = '#ecd48a', wood = '#5d4a3b', band = 3.65, vx = w + 2.45, vd = 1.8;
  m.box(f, -0.03, lo, -d - 0.03, w + 0.03, band - 0.05, 0.03, lime, M.RENDER, 'd');
  m.box(f, -0.07, band - 0.08, -d - 0.07, w + 0.07, band + 0.14, 0.1, cut, M.PLAIN);
  // Twelve-pane windows in dressed stone upstairs; downstairs a small one, a board, the door and another window.
  const win = (g: Frame, x: number, y: number, ww: number, h: number, z = 0) => {
    m.box(g, x - ww / 2 - 0.2, y - 0.16, z, x + ww / 2 + 0.2, y + h + 0.24, z + 0.05, cut, M.PLAIN, 'b');
    sash(m, g, x, y, ww, h, z + 0.04, '#f3ecd6', { panes: ww > 0.7 ? 3 : 2, sill: cut });
    for (const t of [0.25, 0.75]) m.box(g, x - ww / 2, y + h * t - 0.014, z + 0.1, x + ww / 2, y + h * t + 0.014, z + 0.13, '#f3ecd6', M.PLAIN, 'b');
  };
  for (const x of [2, 4.35, 6.8]) win(f, x, 4.95, 0.95, 1.6);
  win(f, 1.85, 1.15, 0.55, 1, 0.03); win(f, 6.7, 0.95, 0.85, 1.35, 0.03);
  const plank = (x: number) => {
    m.box(f, x - 0.62, 0, 0.02, x + 0.62, 2.35, 0.08, cut, M.PLAIN, 'bd');
    m.box(f, x - 0.46, 0.02, 0.07, x + 0.46, 2.16, 0.12, dark, M.PALING, 'bd');
  };
  plank(4.4); plank(9.05);
  win(f, 10.25, 1, 0.6, 1.2, 0.02);
  signs.add(f, 3.28, 1.35, 0.05, 0.75, 0.5, 'Watch House', '#f5f1e6', '#5b5648');
  m.box(f, 0.5, 1.5, 0.03, 0.8, 1.7, 0.06, '#a08a5a', M.PLAIN, 'b');
  // A dark timber seat against the wall.
  m.box(f, 6, 0.4, 0.12, 7.5, 0.47, 0.5, wood, M.PLAIN); m.box(f, 6, 0.62, 0.08, 7.5, 0.86, 0.14, wood, M.PLAIN);
  for (const x of [6.1, 7.32]) m.box(f, x, 0, 0.14, x + 0.08, 0.42, 0.46, wood, M.PLAIN, 'd');
  // Verandah: stone edge, square posts, iron roof hipped at the street corner and tucked under the band.
  m.box(f, -0.1, lo, 0, vx, 0, vd, '#d9c39a', M.STONE, 'bd');
  for (const x of [0.15, 3.59, 5.77, 8.02, vx - 0.2]) m.box(f, x - 0.075, 0, vd - 0.2, x + 0.075, 2.5, vd - 0.05, post, M.PLAIN, 'td');
  m.box(f, -0.1, 2.46, vd - 0.2, vx + 0.05, 2.62, vd - 0.04, post, M.PLAIN);
  m.box(f, -0.1, 2.46, 0, 0.05, 2.62, vd - 0.1, post, M.PLAIN);
  const eave = 2.6, high = 3.46, e = vd + 0.14;
  m.poly([f.at(-0.25, eave, e), f.at(vx + 0.15, eave, e), f.at(vx + 0.15, high, 0), f.at(1.2, high, 0)], '#9db0b8', M.IRON);
  m.poly([f.at(-0.25, eave, 0), f.at(-0.25, eave, e), f.at(1.2, high, 0)], '#8a9ca5', M.IRON);
  m.rod(f.at(-0.25, eave, e), f.at(1.2, high, 0), 0.06, 0.06, '#c3cdd0', 5);
  m.box(f, -0.28, eave - 0.1, e, vx + 0.18, eave + 0.03, e + 0.1, '#dfe0da', M.PLAIN);
  // Downpipe on the street corner, and the one slot high on the blank side wall.
  m.rod(f.at(-0.1, 0, 0.06), f.at(-0.1, 7.1, 0.06), 0.05, 0.05, '#d8cfb8', 6);
  const o = f.at(0, 0, -d);
  win(new Frame(o[0], o[1], o[2], -f.uz, f.ux), 1.5, 5, 0.5, 1);
}

/** 177 Darling Street: a miniature sandstone cottage right on the footpath. */
function cottage177(m: Mesher, f: Frame, w: number, h: House, signs: Signs) {
  const frame = '#5a3a2c', x = w * 0.5;
  for (const s of [w * 0.2, w * 0.8]) sash(m, f, s, 0.85, 0.95, 1.4, 0, frame, { panes: 3, sill: '#e8d8b4' });
  door(m, f, x, 0, 0, h.door!, '#f2ecdc', 0.86);
  // A little white pediment on brackets.
  for (const s of [-0.72, 0.6]) m.box(f, x + s, 2.42, 0, x + s + 0.12, 2.74, 0.34, '#f5f0e2', M.PLAIN, 'b');
  m.box(f, x - 0.85, 2.74, 0, x + 0.85, 2.86, 0.46, '#f5f0e2', M.PLAIN, 'b');
  m.poly([f.at(x - 0.88, 2.86, 0.44), f.at(x + 0.88, 2.86, 0.44), f.at(x, 3.3, 0.44)], '#f5f0e2', M.PLAIN);
  m.poly([f.at(x - 0.9, 2.86, 0.48), f.at(x, 3.33, 0.48), f.at(x, 3.33, 0), f.at(x - 0.9, 2.86, 0)].reverse(), '#e4dcc6', M.PLAIN);
  m.poly([f.at(x + 0.9, 2.86, 0.48), f.at(x + 0.9, 2.86, 0), f.at(x, 3.33, 0), f.at(x, 3.33, 0.48)].reverse(), '#e4dcc6', M.PLAIN);
  signs.add(f, x - 0.96, 2.02, 0.02, 0.78, 0.2, 'Grougar Row', '#f5f0e2', '#4a3130');
  signs.add(f, x + 0.78, 1.62, 0.02, 0.32, 0.21, '177', '#f6f1e4', '#4a3130', true);
}

/** Sixties flats: white decks and fins, brick and sliding glass set back behind a railing. */
function loggias(m: Mesher, f: Frame, len: number, lev: (s: number) => number, b: Block) {
  const deep = 1.15, white = '#ece9e0', n = Math.round(len / 4.3), bw = len / n, top = b.h, sh = lev(1);
  m.box(f, 0, sh, -deep - 0.02, len, top, -deep, b.wc, M.BRICK, 'btdlr');
  for (let s = 1; s <= (b.storeys ?? 2); s++) m.box(f, -0.06, lev(s) - 0.14, -deep, len + 0.06, lev(s) + 0.1, 0.04, white, M.RENDER, 'b');
  for (let k = 0; k <= n; k++) m.box(f, Math.min(len - 0.16, Math.max(0.02, k * bw - 0.07)), sh, -deep, Math.min(len - 0.02, Math.max(0.16, k * bw + 0.07)), top, 0, white, M.RENDER, 'bdt');
  for (let s = 1; s < (b.storeys ?? 2); s++) for (let k = 0; k < n; k++) {
    const y = lev(s) + 0.1, x0 = k * bw + 0.95, x1 = (k + 1) * bw - 0.7;
    m.box(f, x0 - 0.08, y, -deep, x1 + 0.08, y + 2.25, -deep + 0.06, white, M.PLAIN, 'b');
    for (let q = 0; q < 3; q++) glass(m, f, x0 + ((x1 - x0) * q) / 3 + 0.04, y + 0.12, x0 + ((x1 - x0) * (q + 1)) / 3 - 0.04, y + 2.15, -deep + 0.075);
    railing(m, f.at(k * bw + 0.08, y, -0.06), f.at((k + 1) * bw - 0.08, y, -0.06), 0.92, k % 3 ? '#8a7a6a' : '#5c5650', M.BARS);
  }
}

// ── Buildings with awkward plans ────────────────────────────────────────────
function block(m: Mesher, b: Block, signs: Signs): Solid {
  const kind = WALLS[b.wall], n = b.p.length, trim = b.trim ?? '#efe8d8';
  const key = b.shopEdges?.[0] ?? 0, K = b.p[key], L = b.p[(key + 1) % n];
  const base = (ground(K[0], K[1]) + ground(L[0], L[1])) / 2 + 0.06, y0 = b.y ?? 0;
  const lo = b.awning ? y0 : Math.min(...b.p.map(([x, z]) => ground(x, z))) - base - 0.4, top = y0 + b.h;
  const st = b.storeys ?? 2, lev = (s: number) => (s < 1 ? 0 : b.gf ? b.gf + ((s - 1) * (b.h - b.gf)) / (st - 1) : (s * b.h) / st);
  const shops = (f: Frame, len: number, i: number) => {
    const list = b.fronts?.[i] ?? [[0, 1, b.shop ?? '#46544f']];
    for (const [t0, t1, c, name, bg, fg] of list) {
      const x0 = len * t0 + 0.12, x1 = len * t1 - 0.12;
      shopfront(m, f, x0, x1, 0, 0.02, c, 2.65, 0.4);
      if (name) { m.box(f, x0 - 0.1, 2.72, 0, x1 + 0.1, 3.26, 0.22, bg!, M.PLAIN, 'b'); signs.add(f, x0 + Math.min((x1 - x0) / 2, 2.4), 2.8, 0.235, Math.min(x1 - x0 - 0.3, 3.6), 0.38, name, bg!, fg!); }
    }
  };
  const walls = (ring: [number, number][], outer: boolean) => ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, bz - az), f = Frame.wall(bx, bz, ax, az, base);
    const deck = b.flats?.includes(i) && outer;
    m.box(f, 0, lo, -0.01, len, deck ? lev(1) : top, 0, b.wc, kind, 'btdlr');
    if (b.awning) return;
    if (outer) for (const [e, t0, t1, c] of b.decks ?? []) if (e === i) balcony(m, f, [[len * t0, 0], [len * t1, 0]], { d: 1.7, y: lev(1), iron: c, edge: c, rail: M.BARS, timber: true, brace: c, fascia: 0.3, roof: { c, kind: M.IRON, y: lev(2) - 0.1, drop: 0.5, over: 0.2 } });
    if (deck) { loggias(m, f, len, lev, b); shops(f, len, i); return; }
    m.box(f, -0.05, top - 0.1, -0.25, len + 0.05, top + 0.45, 0.02, b.wc, kind, 'd');
    m.box(f, -0.08, top + 0.4, -0.3, len + 0.08, top + 0.55, 0.1, trim, M.PLAIN);
    for (let s = 1; s < st; s++) m.box(f, 0, lev(s) - 0.02, 0, len, lev(s) + 0.18, 0.07, trim, M.PLAIN, 'b');
    const shop = outer && b.shopEdges?.includes(i);
    if (shop && len > 2.4) shops(f, len, i);
    const c = Math.max(1, Math.floor(len / 2.7));
    if (len > 1.6) for (let s = shop ? 1 : 0; s < st; s++)
      for (let k = 0; k < c; k++) {
        const x = (len * (k + 0.5)) / c, p = f.at(x, 0, 0.6);
        if (ground(p[0], p[2]) > base + lev(s) + 0.6) continue;
        sash(m, f, x, lev(s) + 0.8, Math.min(1.25, len / c - 0.7), 1.6, 0, trim, { panes: 2, hood: s > 0, shutters: undefined });
      }
  });
  walls(b.p, true);
  if (b.hole) walls(b.hole, false);
  const V = (p: [number, number][]) => p.map(([x, z]) => new THREE.Vector2(x, z));
  const outer = V(b.p), hole = b.hole ? [V(b.hole)] : [], pts = [...b.p, ...(b.hole ?? [])];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outer, hole)) {
    const T = [i, j, k].map((q): V3 => [pts[q][0], base + top, pts[q][1]]);
    const up = (T[1][2] - T[0][2]) * (T[2][0] - T[0][0]) - (T[1][0] - T[0][0]) * (T[2][2] - T[0][2]) > 0;
    m.poly(up ? T : T.reverse(), b.rc, b.awning ? M.IRON : M.RENDER);
    if (b.awning) m.poly(T.map(([x, y, z]): V3 => [x, y - b.h, z]).reverse(), b.wc, M.RENDER);
  }
  for (const [e, along, text] of b.signs ?? []) {
    const [ax, az] = b.p[e], [bx, bz] = b.p[(e + 1) % n], len = Math.hypot(bx - ax, bz - az);
    signs.add(Frame.wall(bx, bz, ax, az, base), len * along, 2.6, 0.24, 3.6, 0.44, text, '#46544f', '#f7f1df');
  }
  return { p: b.p, top: base + top };
}

/** Everything beyond the survey, as plain masses fading into the paper. `solids` is what's been built already. */
/** The plain shapes of houses further off, as solid as any other. */
export function* backdrop(at: (x: number, z: number) => Mesher, sec: Section, solids: Solid[]): Job<Solid[]> {
  const far: Solid[] = [];
  const tones = ['#e4d8c4', '#d8c9c0', '#cfd3d0', '#dfc9b2'], roofs = ['#b98a72', '#a9aeb4', '#c4beb4', '#8c7f7c'];
  // The middle of everything tall that's been surveyed.
  const done = sec === TOWN ? [] : solids.filter((s) => s.under === undefined && s.top > ground(...s.p[0]) + 2.2).map(({ p }) => ({ p, x: p.reduce((t, q) => t + q[0], 0) / p.length, z: p.reduce((t, q) => t + q[1], 0) / p.length }));
  for (const [i, b] of sec.survey.far.entries()) {
    yield;
    const p = [0, 1, 2, 3].map((k): [number, number] => [b[k * 2], b[k * 2 + 1]]);
    let area = 0;
    p.forEach(([x, z], k) => { const [u, v] = p[(k + 1) % 4]; area += x * v - u * z; });
    if (area < 0) p.reverse(); // so each edge, read backwards, runs left to right from outside
    const cx = p.reduce((s, q) => s + q[0], 0) / 4, cz = p.reduce((s, q) => s + q[1], 0) / 4;
    // Next door's to draw, or something surveyed properly stands here already.
    if (offPaper(sec, cx, cz) || (sec !== TOWN && heir(cx, cz, -94) !== sec.n) || done.some((s) => inside(s.p, cx, cz) || p.some((q) => inside(s.p, cx + (q[0] - cx) * 0.8, cz + (q[1] - cz) * 0.8)) || inside(p, s.x, s.z))) continue;
    const m = at(cx, cz), y = ground(cx, cz), h = Math.max(3.2, Math.min(b[8], 9));
    const [a, e] = [p[1], p[0]], f = Frame.wall(a[0], a[1], e[0], e[1], y), w = Math.hypot(a[0] - e[0], a[1] - e[1]), d = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    m.box(f, 0, -3, -d, w, h, 0, tones[i % 4], M.RENDER, 'td');
    const s: RoofSpec = { c: roofs[i % 4], kind: M.IRON, trim: '#efe8d8', wall: tones[i % 4], wallKind: M.RENDER, over: 0.3, side: 0.3 }, pit = Math.min(0.5, 2.6 / (Math.min(w, d) / 2));
    if (w >= d) hip(m, f, w, d, h, pit, s);
    else hip(m, turn(f, w), d, w, h, pit, s);
    far.push({ p, top: y + h });
  }
  return far;
}

/** Too far past the painted edge to show as more than a scrap of roof. */
const offPaper = (sec: Section, x: number, z: number) => sec !== TOWN && away(sec.path, x, z) > sec.paint + 8 && Math.hypot(x, z) > TOWN.paint + 8;

/** Houses and corner buildings, whose number seeds what's guessed about them. */
export function* buildings(chunks: Chunks, signs: Signs, sec: Section): Job<{ solids: Solid[]; labels: Label[] }> {
  const solids: Solid[] = [], labels: Label[] = [], from = sec.n * 1000;
  for (const [i, h] of sec.houses.entries()) {
    yield;
    const p = prints(sec)[i], cx = (p[0][0] + p[2][0]) / 2, cz = (p[0][1] + p[2][1]) / 2;
    if (offPaper(sec, cx, cz)) continue;
    const s = house(chunks.at(cx, cz), h, from + i, signs, p, prints(sec).slice(0, i).filter(([[x, z]]) => Math.hypot(x - cx, z - cz) < 40));
    solids.push(s);
    const w = Math.hypot(h.f[2] - h.f[0], h.f[3] - h.f[1]), F = Frame.wall(...h.f, 0);
    const slab = (x0: number, x1: number, d: number, top: number, under?: number) => solids.push({ p: ([[x0, d], [x1, d], [x1, 0], [x0, 0]] as P2[]).map(([x, z]): P2 => { const q = F.at(x, 0, z); return [q[0], q[2]]; }), top, under });
    // What steps forward of the front is as solid as the rest: wings, and the walls that hold up a terrace's balcony.
    for (const g of h.gab ?? []) slab(g.at, g.at + g.w, g.out ?? 0.7, s.top - (g.low ?? 0));
    if (h.ver?.bal && w < 7.4) for (const x of [0, w - 0.2]) slab(x, x + 0.2, h.ver.d, s.top);
    // The camera stops at an awning, though you walk under it.
    if (h.awn) { const y = h.floor ?? ground((h.f[0] + h.f[2]) / 2, (h.f[1] + h.f[3]) / 2); slab(0, w, h.awn.d, y + 3.5, y + 2.6); }
    if (h.at) labels.push({ x: (h.f[0] + h.f[2]) / 2, z: (h.f[1] + h.f[3]) / 2, at: h.at });
  }
  for (const b of sec.blocks) {
    yield;
    const s = block(chunks.at(b.p[0][0], b.p[0][1]), b, signs);
    if (b.awning) { solids.push({ ...s, under: s.top - b.h }); continue; }
    solids.push(s);
    if (b.at) for (const e of b.shopEdges ?? [0]) {
      const [ax, az] = b.p[e], [bx, bz] = b.p[(e + 1) % b.p.length];
      labels.push({ x: (ax + bx) / 2, z: (az + bz) / 2, at: b.at });
    }
  }
  return { solids, labels };
}
