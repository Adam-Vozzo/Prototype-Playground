// Turns a recipe into voxels for any rectangle of the world. A small rectangle and the same area of a full bake
// must match byte for byte, so every stage either draws inside a declared reach or reads one.
import { context, type Ctx } from './context.ts';
import { GROUP, MASS_REACH, paintMass } from './materials.ts';
import { drawPiece, pieceBox } from './pieces.ts';
import { drawPlant } from './plants.ts';
import { plan, type Item } from './plan.ts';
import { hash, noise, unit } from './rng.ts';
import { A, AUTO, FLAT, HARD, SHADE, SOFT, Vox, finish, paint } from './vox.ts';
import { BAND, CELL as C, FULL, GH, GROW, GW, rectClip, rectGrow, rectHit, rectUnion, type Placed, type Recipe, type Rect } from './world.ts';

const WEAR = 4; // erosion looks this far for an edge
const HANG = 46; // longest root, drip or stain, downward
const SWING = 9; // how far a root may wander sideways
const LIP = 6; // moss climbs this far up and out

/** What must be loaded around a rectangle for its pixels to come out right. */
const PAD = { l: SWING + LIP + WEAR + 2, r: SWING + LIP + WEAR + 2, t: HANG + LIP + WEAR + 2, b: LIP + WEAR + 2 };

export function bakeRect(r: Recipe, items: readonly Item[], rect: Rect, c: Ctx = context(r)): Uint8Array {
  const want = rectClip(rect);
  const win = rectGrow(want, PAD.l, PAD.t, PAD.r, PAD.b);
  const v = new Vox(win.x, win.y, win.w, win.h);
  for (let band = 2; band >= 0; band--) paintMass(v, c, band);
  for (const i of items) if (i.piece && rectHit(i.box, win)) uncut(v, r, i.piece, () => drawPiece(v, i.piece!, c));
  wear(v, c);
  under(v, c);
  for (const i of items) if (i.plant && rectHit(i.box, win)) drawPlant(v, i.plant);
  over(v, c);
  return finish(v, want);
}

/** Draw a piece, then put back whatever was under the parts of it that have been carved away since. */
function uncut(v: Vox, r: Recipe, p: Placed, draw: () => void): void {
  // Generated pieces (id 0) are removed whole when carved, so only owned ones can have holes in them.
  if (!p.id) return draw();
  const cut = r.cut[p.band];
  const box = pieceBox(p);
  const saved: { x: number; y: number; a: Uint8Array; b: Uint8Array }[] = [];
  const x0 = Math.max(0, Math.floor(box.x / C));
  const y0 = Math.max(0, Math.floor(box.y / C));
  for (let cy = y0; cy < GH && cy * C < box.y + box.h; cy++)
    for (let cx = x0; cx < GW && cx * C < box.x + box.w; cx++) {
      const at = cut[cy * GW + cx];
      if (!at || p.id >= at) continue; // placed after the cut was made
      const q = { x: cx * C, y: cy * C, ...v.copy(cx * C, cy * C, C, C) };
      if (q.a.length) saved.push(q);
    }
  draw();
  for (const q of saved) v.paste(q.x, q.y, C, C, q.a, q.b);
}

/** Eats at outlines and pits faces. Reads a frozen copy, so the order pixels are visited in doesn't matter. */
function wear(v: Vox, c: Ctx): void {
  const { w, h, n, a } = v;
  const s = c.seed + 400;
  const sil = new Uint8Array(n);
  const edge = new Uint8Array(n);
  for (let band = 0; band < 3; band++) {
    const z0 = band * BAND;
    sil.fill(0);
    for (let z = z0; z < z0 + BAND; z++) for (let i = 0, k = z * n; i < n; i++, k++) if (a[k]) sil[i] = 1;
    // Distance to open air, up to WEAR, by repeated erosion.
    edge.fill(0);
    let src = sil.slice();
    for (let d = 1; d <= WEAR; d++) {
      const next = src.slice();
      for (let y = 1; y < h - 1; y++)
        for (let i = y * w + 1, e = i + w - 2; i < e; i++)
          if (src[i] && !(src[i - 1] && src[i + 1] && src[i - w] && src[i + w])) {
            next[i] = 0;
            edge[i] = d;
          }
      src = next;
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!sil[i]) continue;
        const wx = x + v.ox;
        const wy = y + v.oy;
        const e = edge[i];
        const big = noise(wx * 0.075, wy * 0.085, s + band);
        if (!e && big < 0.6) continue;
        const ruin = c.ruin(wx, wy);
        const fine = noise(wx * 0.37, wy * 0.33, s + 9 + band);
        const bite = big * 0.62 + fine * 0.38;
        if (e && bite > 0.98 - ruin * 0.42 + e * 0.045) {
          for (let k = z0 * n + i, z = 0; z < BAND; z++, k += n) if (!(a[k] & HARD)) a[k] = 0;
        } else if (big * 0.84 + fine * 0.16 > 0.9 - ruin * 0.24) {
          // The surface has come away in a sheet: lose the front slice or three.
          let left = big * 0.84 + fine * 0.16 > 0.95 - ruin * 0.24 ? 4 : 2;
          for (let k = z0 * n + i, z = 0; z < BAND - 1 && left; z++, k += n) if (a[k]) {
            if (a[k] & HARD) break;
            a[k] = 0;
            left--;
          }
        }
      }
  }
}

/** Everything that runs downward from an underside or a lip: stains, drips, roots. */
function under(v: Vox, c: Ctx): void {
  const { w, h, n } = v;
  const mask = v.a.slice();
  const s = c.seed + 500;
  const RUST = GROW.indexOf('rust');
  const ROOT = GROW.indexOf('roots');
  const DRIP = GROW.indexOf('drips');
  for (let band = 0; band < 3; band++) {
    const z0 = band * BAND;
    for (let z = z0; z < z0 + BAND; z++) {
      const depth = z - z0;
      for (let y = 1; y < h - 1; y++)
        for (let x = 0; x < w; x++) {
          const i = z * n + y * w + x;
          const m = mask[i];
          if (!m || m & SOFT) continue;
          const wx = x + v.ox;
          const wy = y + v.oy;
          // Stains start under a lip: solid here, and the slice in front is solid just above and open here.
          if (z > z0 && !mask[i - n] && mask[i - n - w]) {
            const g = c.growth(RUST, band, wx, wy);
            const q = hash(wx, wy, band, s);
            if (g > 0.05 && noise(wx * 0.3, wy * 0.05, s + 3) < g * 0.8) {
              const len = 3 + (unit(q, 1) * unit(q, 2) * HANG * 0.9 | 0);
              for (let j = 0; j < len; j++) {
                const k = i + j * w;
                if (y + j >= h || !mask[k] || mask[k - n]) break;
                if (j < len * 0.6 || (wx + j) & 1) v.b[k] = (v.b[k] & ~12) | (SHADE.rust << 2);
              }
            }
          }
          // Only real undersides grow anything, not the joints between bricks.
          if (depth > 7 || y + LIP >= h || mask[i + w] || mask[i + 3 * w] || mask[i + LIP * w]) continue;
          const q = hash(wx, wy, z, s + 1);
          const u = unit(q, 1);
          const root = c.growth(ROOT, band, wx, wy);
          if (u < root * 0.075) {
            const len = 5 + unit(q, 2) * unit(q, 3) * (HANG - 6);
            let px = wx;
            const lean = (unit(q, 4) - 0.5) * 0.3;
            for (let j = 1; j < len; j++) {
              const t = unit(q, 10 + j);
              if (t < 0.22) px += t < 0.11 + lean * 0.3 ? -1 : 1;
              if (px < wx - SWING || px > wx + SWING) px = wx;
              if (y + j >= h || px < v.ox || px >= v.ox + w || mask[z * n + (y + j) * w + px - v.ox]) break;
              v.add(px, wy + j, z, AUTO | SOFT | HARD, paint(A, 1 + (j / len) * 5));
              if (t > 0.94 && j > 4) for (let e = 1; e < 4; e++) v.add(px + (t > 0.97 ? e : -e), wy + j + e, z, AUTO | SOFT | HARD, paint(A, 3));
            }
          } else if (u > 1 - c.growth(DRIP, band, wx, wy) * 0.12) {
            // Lime: short, thick at the top.
            const len = 2 + unit(q, 5) * 7;
            for (let j = 1; j < len; j++) {
              const wide = j < len * 0.3 ? 1 : 0;
              for (let e = -wide; e <= wide; e++) v.add(wx + e, wy + j, z, AUTO | SOFT | HARD, m & HARD ? 0 : paint(0, 0, SHADE.pale));
            }
          }
        }
    }
  }
}

/** Moss sits on tops, thickest where water collects, and spills over the front edge. */
function over(v: Vox, c: Ctx): void {
  const { w, h, n } = v;
  const mask = v.a.slice();
  const s = c.seed + 600;
  for (let band = 0; band < 3; band++)
    for (let z = band * BAND; z < band * BAND + BAND; z++)
      for (let y = LIP; y < h - LIP; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = z * n + y * w + x;
          const m = mask[i];
          if (!m || m & SOFT || mask[i - w] || mask[i - 3 * w] || mask[i - LIP * w]) continue;
          const wx = x + v.ox;
          const wy = y + v.oy;
          const g = c.growth(0, band, wx, wy);
          if (g < 0.04) continue;
          const k = noise(wx * 0.12, wy * 0.1 + z * 0.15, s);
          const cover = g * 1.35 - k * 0.8;
          if (cover <= 0) continue;
          const q = hash(wx, wy, z, s + 1);
          const up = Math.min(LIP - 2, Math.round(cover * 3 + unit(q, 1) * 1.6 - 0.6));
          for (let j = 1; j <= up; j++) v.add(wx, wy - j, z, AUTO | SOFT | HARD, paint(A, 5 + j * 2 + unit(q, 2) * 4));
          const front = z === band * BAND || !mask[i - n];
          const down = Math.min(LIP - 1, Math.round(cover * 3.4 + unit(q, 3) * 2 - 1));
          for (let j = 0; j <= down && front; j++) {
            if (!mask[i + j * w]) break;
            v.b[i + j * w] = paint(A, 8 - j * 1.4 + unit(q, 4) * 3);
          }
          if (g > 0.35 && unit(q, 5) < g * 0.1) {
            // Loose stalks.
            const len = 2 + unit(q, 6) * 4;
            for (let j = 1; j < len && j < LIP; j++) v.add(wx + (j > 3 ? (q & 1) * 2 - 1 : 0), wy - j, z, FLAT | SOFT | HARD, paint(A, 7 + j * 1.6));
          }
        }
}

/** Rectangles that must be rebuilt to get from one recipe to the next. */
export function changed(a: Recipe, ai: readonly Item[], b: Recipe, bi: readonly Item[]): Rect[] {
  if (a.biome !== b.biome || a.seed !== b.seed || a.dress !== b.dress) return [FULL];
  const m = a.mood;
  const k = b.mood;
  if (m.overgrown !== k.overgrown || m.ruined !== k.ruined || m.wet !== k.wet) return [FULL];
  const out: Rect[] = [];
  const G = GROUP * C;
  const spread = (r: Rect) => rectGrow(r, PAD.l, LIP + WEAR + 2, PAD.r, PAD.t);
  for (let band = 0; band < 3; band++) {
    let x0 = GW, y0 = GH, x1 = -1, y1 = -1;
    for (let i = 0; i < GW * GH; i++) {
      if (a.mass[band][i] === b.mass[band][i] && a.reroll[band][i] === b.reroll[band][i] && a.cut[band][i] === b.cut[band][i]) continue;
      const x = i % GW;
      const y = (i / GW) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 >= 0) {
      // A cell can change how its whole 4 × 4 group is divided, and its neighbours' edges.
      const gx = Math.floor(((x0 - 1) * C) / G) * G;
      const gy = Math.floor(((y0 - 1) * C) / G) * G;
      const r = { x: gx, y: gy, w: Math.ceil(((x1 + 2) * C) / G) * G - gx, h: Math.ceil(((y1 + 2) * C) / G) * G - gy };
      out.push(spread(rectGrow(r, MASS_REACH, MASS_REACH, MASS_REACH, MASS_REACH)));
    }
    for (let g = 0; g < GROW.length; g++) {
      const p = a.grow[g * 3 + band];
      const q = b.grow[g * 3 + band];
      let gx0 = GW, gy0 = GH, gx1 = -1, gy1 = -1;
      for (let i = 0; i < GW * GH; i++) {
        if (p[i] === q[i]) continue;
        const x = i % GW;
        const y = (i / GW) | 0;
        if (x < gx0) gx0 = x;
        if (x > gx1) gx1 = x;
        if (y < gy0) gy0 = y;
        if (y > gy1) gy1 = y;
      }
      if (gx1 >= 0) out.push(spread({ x: gx0 * C, y: gy0 * C, w: (gx1 - gx0 + 1) * C, h: (gy1 - gy0 + 1) * C }));
    }
  }
  const key = (i: Item) => JSON.stringify(i.piece ?? i.plant);
  const was = new Map(ai.filter((i) => !i.strung).map((i) => [i.id, i]));
  for (const i of bi) {
    if (i.strung) continue;
    const o = was.get(i.id);
    was.delete(i.id);
    if (o && key(o) === key(i)) continue;
    out.push(spread(i.box));
    if (o) out.push(spread(o.box));
  }
  for (const o of was.values()) out.push(spread(o.box));
  return merge(out.map(rectClip).filter((r) => r.w > 0 && r.h > 0));
}

function merge(list: Rect[]): Rect[] {
  for (let again = true; again; ) {
    again = false;
    outer: for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const u = rectUnion(list[i], list[j]);
        // Join when one bake of both is no bigger than the two apart, padding included.
        const cost = (r: Rect) => (r.w + PAD.l + PAD.r) * (r.h + PAD.t + PAD.b);
        if (cost(u) > cost(list[i]) + cost(list[j])) continue;
        list[i] = u;
        list.splice(j, 1);
        again = true;
        break outer;
      }
  }
  return list;
}

/** Split into pieces small enough to bake and upload without a long wait, nearest to the viewer first. */
export function tiles(rects: Rect[], cx: number, cy: number, tw = 240, th = 270): Rect[] {
  const out: Rect[] = [];
  for (const r of rects) {
    const nx = Math.ceil(r.w / tw);
    const ny = Math.ceil(r.h / th);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = r.x + Math.floor((r.w * i) / nx);
        const y = r.y + Math.floor((r.h * j) / ny);
        out.push({ x, y, w: r.x + Math.floor((r.w * (i + 1)) / nx) - x, h: r.y + Math.floor((r.h * (j + 1)) / ny) - y });
      }
  }
  const far = (r: Rect) => Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy);
  return out.sort((a, b) => far(a) - far(b));
}

export const planOf = (r: Recipe, c = context(r)) => plan(c);
