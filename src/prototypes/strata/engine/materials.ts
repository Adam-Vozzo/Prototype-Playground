// The eight materials. Each has its own way of filling cells, so they differ in outline and not just texture.
import type { Ctx } from './context.ts';
import { noise, unit } from './rng.ts';
import { AUTO, B, DARK, FLAT, HARD, LIT, SHADE, SOFT, paint, type Vox } from './vox.ts';
import { CELL as C, GH, GW, MATERIALS, type Material } from './world.ts';

/** Cells are dressed in 4 × 4 groups, and nothing strays more than this many pixels outside its group. */
export const GROUP = 4;
export const MASS_REACH = 12;

interface Group {
  v: Vox;
  c: Ctx;
  band: number;
  z: number;
  gx: number; // group origin, in cells
  gy: number;
  is(cx: number, cy: number): boolean; // this material, inside this group
  air(cx: number, cy: number): boolean;
}

type Painter = (g: Group) => void;

/** Fill a group with the biggest blocks that fit, sizes chosen by hash. */
function blocks(g: Group, sizes: readonly (readonly [number, number])[], salt: number, draw: (cx: number, cy: number, w: number, h: number, s: number) => void) {
  const used = new Uint8Array(GROUP * GROUP);
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (used[j * GROUP + i] || !g.is(cx, cy)) continue;
      const s = g.c.dress(g.band, g.gx, g.gy, salt + j * 8 + i);
      const [mw, mh] = sizes[s % sizes.length];
      let w = 1;
      let h = 1;
      while (w < mw && i + w < GROUP && !used[j * GROUP + i + w] && g.is(cx + w, cy)) w++;
      grow: while (h < mh && j + h < GROUP) {
        for (let k = 0; k < w; k++) if (used[(j + h) * GROUP + i + k] || !g.is(cx + k, cy + h)) break grow;
        h++;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) used[(j + y) * GROUP + i + x] = 1;
      draw(cx, cy, w, h, s >>> 6);
    }
}

const STONE = [[3, 2], [2, 2], [4, 2], [2, 1], [3, 1], [1, 1], [2, 1], [1, 2]] as const;
const PLATE = [[4, 3], [3, 3], [2, 4], [4, 2], [2, 2], [3, 4]] as const;

const stone: Painter = (g) => {
  const { v, c, z } = g;
  blocks(g, STONE, 100, (cx, cy, w, h, s) => {
    const x = cx * C;
    const y = cy * C;
    const pw = w * C;
    const ph = h * C;
    const open = g.air(cx, cy - 1) || g.air(cx - 1, cy) || g.air(cx + w, cy) || g.air(cx, cy + h);
    const ruin = c.ruin(x, y);
    if (open && w * h < 4 && unit(s, 1) < ruin * 0.55) {
      // Fallen out: only the rubble core is left, set well back.
      v.box(x + 2, y + 2, pw - 3, ph - 2, z + 6, z + 9);
      return;
    }
    const face = 1 + (s % 3);
    const shade = unit(s, 2) < 0.16 ? SHADE.deep : unit(s, 2) > 0.9 ? SHADE.pale : 0;
    const l = g.air(cx - 1, cy) ? (s >>> 3) % 3 : 0;
    const r = g.air(cx + w, cy) ? (s >>> 5) % 3 : 0;
    v.box(x, y, pw, ph, z + 4, z + 9);
    v.box(x + 1 - l, y + 1, pw - 1 + l + r, ph - 1, z + face, z + 9, AUTO, paint(0, 0, shade));
    if (g.air(cx, cy - 1) && unit(s, 4) < 0.45) v.box(x - 2, y - 1, pw + 4, 4, z + 1, z + 9); // coping
    if (g.air(cx, cy + h) && unit(s, 5) < 0.3) v.box(x + 2, y + ph, pw - 4, 2, z + 3, z + 8); // corbel
    if (w > 1 && h > 1 && unit(s, 6) < 0.22) {
      v.cut(x + 5, y + 5, pw - 9, ph - 9, z, z + face + 1);
      if (unit(s, 7) < 0.4) v.box(x + 8, y + 8, pw - 15, ph - 15, z + face + 1, z + 9);
    }
    if (unit(s, 8) < 0.3 + ruin * 0.5) {
      const k = 2 + (s % 3);
      v.cut(x + (s & 1 ? pw - k : 1 - l), y + (s & 2 ? ph - k : 1), k, k, z, z + face + 1);
    }
  });
};

const brick: Painter = (g) => {
  const { v, c, z, band } = g;
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (!g.is(cx, cy)) continue;
      const x = cx * C;
      const y = cy * C;
      v.box(x, y, C, C, z + 2, z + 9);
      if (g.air(cx, cy - 1)) v.box(x - 1, y - 2, C + 2, 3, z + 1, z + 9, AUTO, paint(0, 0, SHADE.pale));
      for (let k = 0; k < 2; k++) {
        const row = cy * 2 + k;
        const bx = x + (row & 1 ? 5 : 0) - (row & 1 && g.air(cx - 1, cy) ? 10 : 0);
        for (let q = bx; q < x + C; q += 10) {
          const s = c.dress(band, cx, cy, 200 + k * 4 + (q < x ? 1 : 0));
          const by = y + k * 5;
          const tooth = q < x || (q + 10 > x + C && g.air(cx + 1, cy));
          if (tooth && unit(s, 1) < 0.7) v.box(q < x ? x - 3 : q, by, q < x ? 4 : x + C + 3 - q, 4, z + 2, z + 8);
          // Most of a wall is left plain. Courses show in patches, and always near an opening.
          const near = g.air(cx - 1, cy) || g.air(cx + 1, cy) || g.air(cx, cy + 1);
          const show = noise(q * 0.045, by * 0.06, c.seed + 5) > (near ? 0.36 : 0.56);
          if (!show) continue;
          v.cut(q, by + 4, 10, 1, z + 2, z + 2);
          v.cut(q + 9, by, 1, 4, z + 2, z + 2);
          const lost = unit(s, 2);
          if (lost < 0.03 + c.ruin(q, by) * 0.24) v.cut(q, by, 9, 4, z + 2, z + 4);
          else if (lost > 0.9) v.box(q, by, 9, 4, z + 1, z + 2, AUTO, paint(0, 0, SHADE.pale));
          else if (lost > 0.8) v.box(q, by, 9, 4, z + 2, z + 2, AUTO, paint(0, 0, SHADE.deep));
        }
      }
    }
};

const plate: Painter = (g) => {
  const { v, c, z } = g;
  blocks(g, PLATE, 300, (cx, cy, w, h, s) => {
    const x = cx * C;
    const y = cy * C;
    const pw = w * C;
    const ph = h * C;
    const rust = unit(s, 1) < 0.1 + c.ruin(x, y) * 0.5 ? SHADE.rust : unit(s, 1) > 0.88 ? SHADE.deep : 0;
    v.box(x, y, pw, ph, z + 3, z + 9);
    v.box(x + 1, y + 1, pw - 1, ph - 1, z + 2, z + 3, AUTO, paint(0, 0, rust));
    const style = s % 10;
    if (style < 2 && w > 1) for (let i = 5; i < pw - 4; i += 4) v.cut(x + i, y + 4, 2, ph - 7, z + 2, z + 2);
    else if (style === 2 && w > 1 && h > 1) {
      for (let j = 6; j < ph - 5; j += 3) v.cut(x + 5, y + j, pw - 9, 1, z + 2, z + 4);
    } else if (style < 6) {
      for (let i = 3; i < pw - 1; i += 6) {
        v.box(x + i, y + 3, 1, 1, z + 1, z + 1);
        v.box(x + i, y + ph - 3, 1, 1, z + 1, z + 1);
      }
    }
    // Flanges where the skin meets air: the clean straight outline is what says "plate".
    for (let i = 0; i < w; i++) {
      if (g.air(cx + i, cy - 1)) v.box(x + i * C - 1, y - 1, C + 2, 3, z + 1, z + 9);
      if (g.air(cx + i, cy + h)) v.box(x + i * C - 1, y + ph - 2, C + 2, 3, z + 1, z + 9);
    }
    for (let j = 0; j < h; j++) {
      if (g.air(cx - 1, cy + j)) v.box(x - 1, y + j * C, 3, C, z + 1, z + 9);
      if (g.air(cx + w, cy + j)) v.box(x + pw - 2, y + j * C, 3, C, z + 1, z + 9);
    }
  });
};

const timber: Painter = (g) => {
  const { v, c, z, band } = g;
  // Boards run along the longer side of whatever part of the shape is in this group.
  let cols = 0;
  let rows = 0;
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++)
      if (g.is(g.gx + i, g.gy + j)) {
        cols |= 1 << i;
        rows |= 1 << j;
      }
  const bits = (n: number) => (n & 1) + ((n >>> 1) & 1) + ((n >>> 2) & 1) + ((n >>> 3) & 1);
  const tall = bits(cols) < bits(rows);
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (!g.is(cx, cy)) continue;
      const x = cx * C;
      const y = cy * C;
      const lo = tall ? g.air(cx, cy - 1) : g.air(cx - 1, cy);
      const hi = tall ? g.air(cx, cy + 1) : g.air(cx + 1, cy);
      for (let k = 0; k < 2; k++) {
        // One board per half cell. Its hash is shared along the group, so it reads as one plank.
        const s = tall ? c.dress(band, g.gx + i, 0, 400 + k) : c.dress(band, g.gx, g.gy, 400 + j * 2 + k);
        const e = c.dress(band, cx, cy, 440 + k);
        const jl = lo ? e % 7 : 0;
        const jh = hi ? (e >>> 4) % 7 : 0;
        const board = (a: number, b: number, len: number, t: number, z0: number, p: number) =>
          tall ? v.box(x + b, y + a, t, len, z0, z + 9, AUTO, p) : v.box(x + a, y + b, len, t, z0, z + 9, AUTO, p);
        if ((lo || hi) && unit(e, 3) < c.ruin(x, y) * 0.4) {
          board(lo ? 5 : 0, k * 5, 5, 4, z + 5, 0);
          continue;
        }
        const face = 2 + (s % 2);
        board(-jl, k * 5, C + jl + jh, 4, z + face, paint(0, 0, s % 5 === 0 ? SHADE.pale : s % 5 === 1 ? SHADE.deep : 0));
        board(0, k * 5 + 4, C, 1, z + face + 2, 0);
        if (unit(e, 1) < 0.25) tall ? v.cut(x + k * 5 + 2, y + (e % 5), 1, 5, z + face, z + face) : v.cut(x + (e % 5), y + k * 5 + 2, 5, 1, z + face, z + face); // grain
      }
      // Cross members bolted over the boards.
      const at = c.dress(band, tall ? 0 : g.gx, tall ? g.gy : 0, 460) % GROUP;
      if (tall && j === at) {
        v.box(x - (g.air(cx - 1, cy) ? 3 : 0), y + 2, C + (g.air(cx - 1, cy) ? 3 : 0) + (g.air(cx + 1, cy) ? 3 : 0), 5, z + 1, z + 3);
        v.set(x + 5, y + 4, z);
      } else if (!tall && i === at) {
        v.box(x + 2, y, 5, C, z + 1, z + 3);
        if (j === 1) v.set(x + 4, y + 4, z);
      }
    }
};

const lattice: Painter = (g) => {
  const { v, c, z, band } = g;
  const H = AUTO | HARD;
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (!g.is(cx, cy)) continue;
      const x = cx * C;
      const y = cy * C;
      const up = g.air(cx, cy - 1);
      const dn = g.air(cx, cy + 1);
      for (const q of [z + 2, z + 7]) {
        if (g.air(cx - 1, cy)) v.box(x, y, 2, C, q, q + 1, H);
        if (g.air(cx + 1, cy)) v.box(x + C - 2, y, 2, C, q, q + 1, H);
        if (dn) v.box(x, y + C - 2, C, 2, q, q + 1, H);
        if (cy % 2 === 0) v.box(x, y, C, 1, q, q, H);
        if (cx % 4 === 0) v.box(x, y, 2, C, q, q + 1, H);
        // Braces span 2 × 2 cells and flip from bay to bay.
        const bx = cx >>> 1;
        const by = cy >>> 1;
        const flip = (bx + by + (q > z + 4 ? 1 : 0)) & 1;
        const lost = unit(c.dress(band, bx * 2, by * 2, 500 + flip)) < 0.12 + c.ruin(x, y) * 0.3;
        if (!lost)
          for (let k = 0; k < C; k++) {
            const t = (cx & 1) * C + k;
            const yy = flip ? 19 - t : t;
            if (yy >>> 0 >= (cy & 1) * C && yy < (cy & 1) * C + C) v.box(x + k, by * 20 + yy, 2, 2, q, q, H);
          }
      }
      if (up) v.box(x - 1, y - 1, C + 2, 3, z + 1, z + 9);
    }
};

const pipes: Painter = (g) => {
  const { v, c, z, band } = g;
  const s = c.dress(band, g.gx, g.gy, 600);
  const tall = s % 5 < 3;
  for (let a = 0; a < GROUP; a++) {
    const q = c.dress(band, g.gx, g.gy, 610 + a);
    const r = 2 + (q % 3);
    const dz = (q >>> 3) % 3;
    for (let b = 0; b < GROUP; b++) {
      const cx = g.gx + (tall ? a : b);
      const cy = g.gy + (tall ? b : a);
      if (!g.is(cx, cy)) continue;
      const x = cx * C;
      const y = cy * C;
      const deep = !g.air(cx - 1, cy) && !g.air(cx + 1, cy) && !g.air(cx, cy - 1) && !g.air(cx, cy + 1);
      if (deep) v.box(x, y, C, C, z + 8, z + 9);
      const col = paint(0, 0, (q >>> 6) % 6 === 0 ? SHADE.rust : 0);
      if (tall) v.pipeV(x + 5, y, C, r, z + dz, AUTO, col);
      else v.pipeH(x, y + 5, C, r, z + dz, AUTO, col);
      if (b === (q >>> 9) % 4) {
        // A flange, and now and then a valve.
        if (tall) v.box(x + 4 - r, y + 3, r * 2 + 3, 3, z + dz, z + dz + r * 2);
        else v.box(x + 3, y + 4 - r, 3, r * 2 + 3, z + dz, z + dz + r * 2);
        if (unit(q, 3) < 0.25) v.disc(x + 5, y + 5, 3, z, z + 1, AUTO, paint(B, 5), 1);
      }
    }
  }
  // Fill the empty half between pipes in the other direction so the mass still reads as one thing.
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (!g.is(cx, cy) || unit(c.dress(band, cx, cy, 630)) > 0.5) continue;
      if (tall) v.pipeH(cx * C, cy * C + 5, C, 1, z + 6);
      else v.pipeV(cx * C + 5, cy * C, C, 1, z + 6);
    }
};

const rock: Painter = (g) => {
  const { v, c, z, band } = g;
  const s = c.seed + band * 17;
  const x0 = Math.max(v.ox, g.gx * C - MASS_REACH);
  const x1 = Math.min(v.ox + v.w, (g.gx + GROUP) * C + MASS_REACH);
  const y0 = Math.max(v.oy, g.gy * C - MASS_REACH);
  const y1 = Math.min(v.oy + v.h, (g.gy + GROUP) * C + MASS_REACH);
  for (let y = y0; y < y1; y++) {
    // Strata: every bed sits a little further in or out than the one above.
    const bed = Math.floor((y + noise(0, y * 0.05, s) * 12) / 8);
    const step = (unit(bed, s, 1) - 0.5) * 9;
    for (let x = x0; x < x1; x++) {
      const wx = x + (noise(x * 0.07, y * 0.09, s + 2) - 0.5) * 12 + step;
      const wy = y + (noise(x * 0.06, y * 0.07, s + 3) - 0.5) * 11;
      if (!g.is(Math.floor(wx / C), Math.floor(wy / C))) continue;
      const f = noise(x * 0.035, bed * 0.7, s + 4) * 0.7 + noise(x * 0.12, y * 0.12, s + 5) * 0.3;
      const face = 1 + Math.floor(f * 6);
      const shade = unit(bed, s, 6) < 0.2 ? SHADE.deep : unit(bed, s, 6) > 0.88 ? SHADE.pale : 0;
      v.box(x, y, 1, 1, z + face, z + 9, AUTO, paint(0, 0, shade));
    }
  }
};

const glass: Painter = (g) => {
  const { v, c, z, band } = g;
  const H = AUTO | HARD;
  for (let j = 0; j < GROUP; j++)
    for (let i = 0; i < GROUP; i++) {
      const cx = g.gx + i;
      const cy = g.gy + j;
      if (!g.is(cx, cy)) continue;
      const x = cx * C;
      const y = cy * C;
      const s = c.dress(band, cx, cy, 700);
      const gone = unit(s, 1) < 0.1 + c.ruin(x, y) * 0.75;
      if (!gone) {
        // A pane is a sparse weave with one bright streak, so what's behind still shows.
        for (let q = 0; q < C; q++)
          for (let p = 0; p < C; p++) {
            const streak = (p + q + (s % 9)) % 23 < 2;
            if (streak) v.set(x + p, y + q, z + 5, LIT | SOFT, paint(0, 0, SHADE.pale));
            else if ((x + p + (y + q) * 3) % 8 === 0) v.set(x + p, y + q, z + 5, FLAT | SOFT);
          }
        if (unit(s, 2) < 0.25) v.line(x + (s % 8), y, x + 9 - (s % 5), y + 9, 1, z + 5, z + 5, DARK | SOFT);
      } else if (unit(s, 3) < 0.6) {
        for (let q = 0; q < 6; q++) v.box(x, y + C - q, Math.max(0, 6 - q - (s % 3)), 1, z + 5, z + 5, FLAT | SOFT);
      }
      v.box(x, y, C, 1, z + 4, z + 5, H);
      v.box(x, y, 1, C, z + 4, z + 5, H);
      if (cx % 4 === 0 || g.air(cx - 1, cy)) v.box(x - 1, y, 3, C, z + 2, z + 7, H);
      if (g.air(cx + 1, cy)) v.box(x + C - 2, y, 3, C, z + 2, z + 7, H);
      if (cy % 6 === 0 || g.air(cx, cy - 1)) v.box(x - 1, y - 1, C + 2, 3, z + 2, z + 7, H);
      if (g.air(cx, cy + 1)) v.box(x - 1, y + C - 2, C + 2, 3, z + 2, z + 7, H);
    }
};

const PAINT: Record<Material, Painter> = { stone, brick, plate, timber, lattice, pipes, rock, glass };

/** Draw every mass in one band that can reach the window. */
export function paintMass(v: Vox, c: Ctx, band: number): void {
  const gx0 = Math.max(0, Math.floor((v.ox - MASS_REACH) / C / GROUP));
  const gy0 = Math.max(0, Math.floor((v.oy - MASS_REACH) / C / GROUP));
  const gx1 = Math.min(Math.ceil(GW / GROUP) - 1, Math.floor((v.ox + v.w + MASS_REACH) / C / GROUP));
  const gy1 = Math.min(Math.ceil(GH / GROUP) - 1, Math.floor((v.oy + v.h + MASS_REACH) / C / GROUP));
  const air = (cx: number, cy: number) => !c.cell(band, cx, cy);
  for (let j = gy0; j <= gy1; j++)
    for (let i = gx0; i <= gx1; i++) {
      const gx = i * GROUP;
      const gy = j * GROUP;
      let seen = 0;
      for (let y = 0; y < GROUP; y++)
        for (let x = 0; x < GROUP; x++) if (gx + x < GW && gy + y < GH) seen |= 1 << c.cell(band, gx + x, gy + y);
      for (let m = 1; m <= MATERIALS.length; m++) {
        if (!(seen & (1 << m))) continue;
        PAINT[MATERIALS[m - 1]]({
          v,
          c,
          band,
          z: c.z0(band),
          gx,
          gy,
          is: (cx, cy) => cx >= gx && cy >= gy && cx < gx + GROUP && cy < gy + GROUP && cx < GW && cy < GH && c.cell(band, cx, cy) === m,
          air,
        });
      }
    }
}
