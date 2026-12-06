// Shared strokes of the round-2 machine painters (bar-screen, pump-heart, weir-gate, crosshead).
// Not a machine: index.ts registers nothing from here. Three ways to put iron on the back plane:
//   iron()   plate or casting in flat steps (L2, FLAT), lit by every family at 1.5 and by the organ
//            at 0.8 (art bible 4: iron is darker than brick in the player's light). Iron substrate.
//   head()   a 2 x 2 rivet or bolt head on the even world lattice: where rivet-buttons grow (R2).
//   cut()    a casting drawn in section, the way the play plane's iron solids are (section.ts): K0
//            with a K2 hatch every 4 px (world phase), a pale cut line on its top edges (S1, A2 in
//            the upper works), K3 sides, K2 undersides. Exact pixels: the section reads with every
//            light off and keeps its ink under the line (MARK.KEEP_WET), as solids do.
//   dashes() an engineer's hidden line over the machine itself (K3, 4 on 3 off, world phase) for
//            a part that runs on behind a plate; materials.hiddenLine does the same inside masonry.
// Every phase comes from world px (ctx.ox + x, ctx.oy + y). Node-safe, erasable syntax only.
import { H, LAYER, MARK, P, W, type PaintCtx, type Pal } from '../../contracts';
import { COL, SUB, hByte, linRgb, setSub, type Lin } from '../materials';

export const ALL = 1.5, ORGAN = 0.8;

export type Mask = (x: number, y: number) => boolean;

/** Plate iron at one pixel: `k` x the base colour, height h (eblib units). Skips play-plane solids. */
export function iron(ctx: PaintCtx, x: number, y: number, k: number, h: number, feature: number = SUB.NONE, base: Lin = COL.IRON): void {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
  ctx.surface(x, y, linRgb(base.r * k, base.g * k, base.b * k), hByte(h), LAYER.MACHINE);
  setSub(ctx, x, y, feature, SUB.MAT_IRON);
  ctx.factor(x, y, ALL, ORGAN);
}

/** A 2 x 2 rivet head whose top-left snaps to the even world lattice; only where `on` holds. */
export function head(ctx: PaintCtx, hx: number, hy: number, on: Mask | null, base: Lin = COL.IRON, k = 2.0): void {
  hx = Math.floor((ctx.ox + Math.round(hx)) / 2) * 2 - ctx.ox;
  hy = Math.floor((ctx.oy + Math.round(hy)) / 2) * 2 - ctx.oy;
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const x = hx + dx, y = hy + dy;
    if (on && !on(x, y)) continue;
    iron(ctx, x, y, k, 3.2, SUB.RIVET, base);
  }
}

/** Rivet heads every `pitch` px along a straight run from (x0, y0) to (x1, y1). */
export function headRow(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, pitch: number, on: Mask | null, base: Lin = COL.IRON): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(0, Math.floor(len / pitch));
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : (i * pitch) / len;
    head(ctx, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, on, base);
  }
}

/** A bolt circle: n heads on radius r round (cx, cy), starting at angle a0. */
export function boltCircle(ctx: PaintCtx, cx: number, cy: number, r: number, n: number, a0: number, on: Mask | null, base: Lin = COL.IRON): void {
  for (let i = 0; i < n; i++) {
    const a = a0 + (2 * Math.PI * i) / n;
    head(ctx, cx + r * Math.cos(a) - 0.5, cy + r * Math.sin(a) - 0.5, on, base);
  }
}

/** A part drawn in section over the box [x0, x1] x [y0, y1] where `inside` holds. The pixel is
 *  first written as dark iron on L2 (so it is a machine pixel with iron behind it), then as exact
 *  section ink. `rim` false: no cut line, flat ink and hatch only (a part seen through a cut). */
export function cut(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, inside: Mask, rim = true, hatch = true): void {
  const floor: Pal = (ctx as { upper?: boolean }).upper ? P.A2 : P.S1;
  const xa = Math.max(0, Math.floor(x0)), xb = Math.min(W - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(H - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
    if (ctx.solid[y * W + x] || !inside(x, y)) continue;
    const up = !inside(x, y - 1), dn = !inside(x, y + 1), lr = !inside(x - 1, y) || !inside(x + 1, y);
    const wx = ctx.ox + x, wy = ctx.oy + y;
    let col: Pal = P.K0, flags: number = MARK.KEEP_WET;
    if (rim && (up || dn || lr)) {
      col = up ? floor : lr ? P.K3 : P.K2;
      flags = MARK.FLOOR | MARK.KEEP_WET;
    } else if (hatch && (((wx + wy) % 4) + 4) % 4 === 0) col = P.K2;
    iron(ctx, x, y, 0.5, 1.0);
    ctx.exact(x, y, col, flags);
  }
}

/** Exact K3 dashes, 4 on and 3 off by world phase, along a straight run, where `on` holds. */
export function dashes(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, on: Mask | null, col: Pal = P.K3): void {
  const horiz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= len; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / len), y = Math.round(y0 + ((y1 - y0) * i) / len);
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) continue;
    if (on && !on(x, y)) continue;
    const ph = horiz ? ctx.ox + x : ctx.oy + y;
    if (((ph % 7) + 7) % 7 >= 4) continue;
    ctx.exact(x, y, col, MARK.KEEP_WET);
  }
}

/** Distance from (x, y) to the segment a-b, and the position along it (0..1). */
export function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number): [number, number] {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  let t = ((x - ax) * dx + (y - ay) * dy) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [Math.hypot(x - (ax + dx * t), y - (ay + dy * t)), t];
}

/** The den region of a room (R5f): the 4-connected open tiles reached from its `d` mark, as a
 *  tile mask (COLS x ROWS), or null when the room has no den. Machines leave it alone. */
export function denTiles(ctx: PaintCtx, cols: number, rows: number, open: (t: number) => boolean): Uint8Array | null {
  const rest = ctx.room.marks.find((m) => m.kind === 'rest');
  if (!rest) return null;
  const seen = new Uint8Array(cols * rows);
  const stack = [rest.ty * cols + rest.tx];
  seen[stack[0]] = 1;
  while (stack.length) {
    const k = stack.pop()!;
    const tx = k % cols, ty = (k - tx) / cols;
    const nb = [tx + 1, ty, tx - 1, ty, tx, ty + 1, tx, ty - 1];
    for (let j = 0; j < 8; j += 2) {
      const nx = nb[j], ny = nb[j + 1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const n = ny * cols + nx;
      if (seen[n] || !open(ctx.room.tiles[n])) continue;
      seen[n] = 1; stack.push(n);
    }
  }
  return seen;
}
