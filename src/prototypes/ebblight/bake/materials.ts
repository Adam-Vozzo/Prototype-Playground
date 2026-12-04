// STUB(foundation): replace this file
// Owner: terrain bake (assignment 3). Brick, ashlar, iron plate, rivets, copper pipe, limescale.
// The helpers a machine painter may call (ENGINE.md 2.2) write flat colours until assignment 3
// lands: iron plate S2, rivets S4, copper pipe V3, hidden lines K3. Node-safe.
import { P, PAL, type PaintCtx } from '../contracts';

function box(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, rgb: number, height: number, layer: number): void {
  const xa = Math.max(0, Math.floor(Math.min(x0, x1))), xb = Math.min(319, Math.floor(Math.max(x0, x1)));
  const ya = Math.max(0, Math.floor(Math.min(y0, y1))), yb = Math.min(179, Math.floor(Math.max(y0, y1)));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) ctx.surface(x, y, rgb, height, layer);
}

export function ironPlate(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, salt: number, layer: number): void {
  void salt;
  box(ctx, x0, y0, x1, y1, PAL[P.S2], 128, layer);
}

export function rivetRow(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, pitch: number, size: number): void {
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const n = Math.max(1, Math.floor(len / Math.max(1, pitch)));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    box(ctx, x, y, x + size - 1, y + size - 1, PAL[P.S4], 200, 2);
  }
}

export function copperPipe(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number, layer: number): void {
  box(ctx, x0, y0, x1, y1, PAL[P.V3], 160, layer);
}

export function hiddenLine(ctx: PaintCtx, x0: number, y0: number, x1: number, y1: number): void {
  const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= len; i++) {
    if (i % 7 >= 4) continue;                       // dashes 4 on, 3 off
    const x = Math.round(x0 + ((x1 - x0) * i) / len), y = Math.round(y0 + ((y1 - y0) * i) / len);
    if (x >= 0 && x < 320 && y >= 0 && y < 180) ctx.exact(x, y, P.K3);
  }
}
