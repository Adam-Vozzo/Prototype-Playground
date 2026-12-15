// The gate-valve stack of a den (r00 Valve House, where it is the room's machine; the `valve` props
// of the r21 and r30 dens; ref-4, ref4_den.py stage 1 "the machine of the den" and stage 2). Read
// from the floor up the way every gate valve stacks: riser flange, body, bonnet flange, bonnet dome,
// gland, two yoke arms and their bridge, the spindle, the hand-wheel. Wide, narrow, wide, narrow:
// the silhouette is the valve, taller than it is wide (R1: ref-4's 29 x 61 px, scaled to the
// chamber). Black iron (#3b4143), a step darker than brick; bolts on both flanges read by relief.
// Light factors 1.0 for every family and 0.3 of the organ: in the player's light the valve stays
// a dark mass against lit brick (ref-4 k_amber). Round 2 (AD7): the stack is exact ink (K1 castings
// with a K2 west edge, K2 flanges with a K3 top, K3 yoke, spindle, wheel and bolts) and throws a
// 3 px shadow on the wall away from the den's lamp: round 1's lit stack dithered to a smear.
//
// Where the box is wide enough (the room's machine in r00), the stack stands at its west end,
// one tile in, under a relieving arch of ashlar with the recess a little darker (ref-4's ring
// and recess); a narrow `valve` prop is filled by the stack alone. The stack's height is the
// box's (r00: 45 of 50 px, WORLD.md: x 12-15, y 14-22; r21's valve: 30 px). The spindle runs on up
// into the masonry as a hidden line. Node-safe, erasable syntax only.
import { H, LAYER, MARK, P, TILE, W, type Pal, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { SUB, ashlarAt, brickAt, hByte, hexLin, hiddenLine, layerAt, linRgb, setSub, type Lin } from '../materials';

const IRON = hexLin(0x3b4143);         // ref-4: rusted black iron
const ALL = 1.0, ORGAN = 0.3;
const REF_H = 61, REF_W = 29;

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const wide = bw >= 2.2 * REF_W * Math.min(1, (bh * 0.9) / REF_H);
  // stack height: 45 of the box's 50 in r00 (the hand-wheel's crown stays clear of the soffit); a
  // narrow valve prop is filled
  const stackH = wide ? Math.round(bh * 0.9) : bh;
  const s = Math.min(stackH / REF_H, bw / REF_W);
  const F = y1 + 1;                                          // the floor the riser flange stands on
  const sw = Math.round(REF_W * s);
  const VCX = wide ? x0 + TILE + ((sw - 1) >> 1) : x0 + ((bw - 1) >> 1);   // west end, one tile in
  const Y = (refY: number) => F - Math.round((125 - refY) * s);           // ref-4: floor 125
  const X = (dx: number) => VCX + Math.round(dx * s);
  const R = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => x >= ax && x < bx && y >= ay && y < by;
  const th = (n: number) => Math.max(n >= 2 ? 2 : 1, Math.round(n * s));  // a thickness that never vanishes

  // parts, ref-4 numbers about VCX and the floor
  const flRiser = (x: number, y: number) => R(x, y, X(-13), F - th(5), X(14), F);
  // round 3 (R16, AD4): ref-4's proportions, wider at the bonnet: its flange and dome stand out
  // past the body by more than the riser flange does
  const flBon = (x: number, y: number) => R(x, y, X(-16), Y(110) - th(4), X(17), Y(110));
  const bodyP = (x: number, y: number) => R(x, y, X(-9), Y(110), X(10), F - th(5));
  const domeCy = Y(110) - th(4), domeRx = 12.5 * s, domeRy = 9.5 * s;
  const dome = (x: number, y: number) => y < domeCy && ((x - (VCX + 0.5 * s)) / domeRx) ** 2 + ((y - domeCy) / domeRy) ** 2 < 1;
  const glandY1 = Math.min(Y(98), Math.round(domeCy - domeRy) + 1);
  const gland = (x: number, y: number) => R(x, y, X(-3), glandY1 - th(5), X(4), glandY1);
  const yokeY0 = Y(85), yokeY1 = Math.max(Y(101), glandY1 - 1);
  const yokeL = (x: number, y: number) => R(x, y, X(-8), yokeY0, X(-8) + th(3), yokeY1);
  const yokeR = (x: number, y: number) => R(x, y, X(9) - th(3), yokeY0, X(9), yokeY1);
  const bridge = (x: number, y: number) => R(x, y, X(-10), Y(83), X(11), Y(83) + th(4));
  const spin = (x: number, y: number) => R(x, y, VCX, y0, VCX + th(2), glandY1);
  const wcx = VCX + 1 * s, wcy = Y(74), wr = 9.5 * s;
  const wrim = Math.max(1.4, 2.0 * s), whub = Math.max(1.4, 2.0 * s), wsp = Math.max(0.7, 0.8 * s);
  const wheel = (x: number, y: number) => {
    const px = x - wcx, py = y - wcy, d = Math.hypot(px, py);
    if ((d >= wr - wrim && d < wr) || d < whub) return true;
    if (!(d < wr - wrim / 2)) return false;
    for (let k = 0; k < 2; k++) {
      const a = 0.3 + (2 * Math.PI * k) / 4;
      if (Math.abs(-px * Math.sin(a) + py * Math.cos(a)) < wsp) return true;
    }
    return false;
  };
  const castings = (x: number, y: number) => bodyP(x, y) || flRiser(x, y) || flBon(x, y) || dome(x, y) || gland(x, y);

  const put = (x: number, y: number, k: number, h: number, feature: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    ctx.surface(x, y, linRgb(IRON.r * k, IRON.g * k, IRON.b * k), hByte(h), LAYER.MACHINE);
    setSub(ctx, x, y, feature, SUB.MAT_IRON);
    ctx.factor(x, y, ALL, ORGAN);
  };

  /* the relieving arch over the valve and its recess (L1, ref-4: arch(VCX, 28 / 22, 83, FLOOR)) */
  if (wide) {
    const spring = Y(83), ho = 28 * s, hi = 22 * s;
    const inArchP = (x: number, y: number, half: number) => {
      const dx = x - VCX;
      if (Math.abs(dx) < half && y >= spring && y < F) return true;
      return Math.hypot(dx, y - spring) < half && y < spring + 1;
    };
    const t: Lin = { r: 0, g: 0, b: 0 };
    for (let y = Math.max(0, Math.floor(spring - ho)); y < Math.min(H, F); y++) { if ((++rowTick & 7) === 0) yield;
      for (let x = Math.max(0, Math.floor(VCX - ho)); x <= Math.min(W - 1, Math.ceil(VCX + ho)); x++) {
        const i = y * W + x;
        if (ctx.solid[i] || !inArchP(x, y, ho)) continue;
        const l = layerAt(ctx, x, y);
        if (l !== LAYER.WALL) continue;                        // only over the back wall
        const wx = ctx.ox + x, wy = ctx.oy + y;
        if (!inArchP(x, y, hi)) {
          const j = ashlarAt(wx, wy, t, 10, 10, 8);
          const k = 0.86;
          ctx.surface(x, y, linRgb(t.r * k, t.g * k, t.b * k), j.mortar ? hByte(0.3) : hByte(1.5), LAYER.WALL);
          setSub(ctx, x, y, j.mortar ? SUB.JOINT : SUB.NONE, SUB.MAT_BRICK);
        } else {
          const j = brickAt(wx, wy, t, 4);
          const k = 0.85;
          ctx.surface(x, y, linRgb(t.r * k, t.g * k, t.b * k), j.mortar ? 0 : hByte(1.0), LAYER.WALL);
          setSub(ctx, x, y, j.mortar ? SUB.JOINT : SUB.NONE, SUB.MAT_BRICK);
        }
      }
    }
  }

  /* the stack (round 2, AD7): exact ink, so it is a clean black stack in the lamp and with every
   * light off, never a dithered smear (ref-4: castings a step darker than brick, flanges a step
   * lighter, the yoke, spindle and wheel K3 against the K2 recess). The pixel is first written as
   * black iron (substrate, factors), then as ink. */
  const ink = (x: number, y: number, pal: Pal, k: number, h: number, feature: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    put(x, y, k, h, feature);
    ctx.exact(x, y, pal, MARK.KEEP_WET);
  };
  const ya = Math.max(0, y0), yb = Math.min(H - 1, y1);
  const xa = Math.max(0, X(-16) - 1), xb = Math.min(W - 1, X(17) + 1);
  for (let y = ya; y <= yb; y++) { if ((++rowTick & 7) === 0) yield; for (let x = xa; x <= xb; x++) {
    // round 3 (AD4, R15 "nothing cool in the pool"): the den's amber owns these pixels, so the
    // stack is inked on the amber owner's ramp: K0 and K1 castings, B1 yoke, spindle, wheel and
    // flanges, B2 for the lit edges (a flange's top, the wheel's rim on the lamp side). No K2 or
    // K3 is left inside the lamp (round 2: 190 px in D2, 242 in D1; ref-4: 9).
    if (wheel(x, y)) { ink(x, y, y < wcy - wr * 0.45 ? P.B2 : P.B1, 3.4, 3.0, SUB.NONE); continue; }
    if (yokeL(x, y) || yokeR(x, y) || bridge(x, y) || spin(x, y)) { ink(x, y, P.B1, 2.8, 2.8, SUB.NONE); continue; }
    if (flRiser(x, y) || flBon(x, y)) {
      const top = !(flRiser(x, y - 1) || flBon(x, y - 1));
      ink(x, y, top ? P.B2 : P.B1, 1.4, 2.8, SUB.NONE); continue;
    }
    if (bodyP(x, y) || dome(x, y) || gland(x, y)) {
      const west = !castings(x - 1, y);
      ink(x, y, west ? P.K0 : P.K1, 0.8, 2.1, SUB.NONE);
    }
  } }
  /* its cast shadow: 3 px on the wall on the far side from the den's lamp (the `d` mark), where
   * the player's light does not reach (ref-4: amber x 0.3 behind the castings) */
  const rest = ctx.room.marks.find((m) => m.kind === 'rest');
  const toLamp = rest && rest.tx * TILE + 2 < VCX ? -1 : 1;
  for (let y = ya; y <= yb; y++) { if ((++rowTick & 7) === 0) yield; for (let x = xa - 4; x <= xb + 4; x++) {
    if (x < 0 || x >= W || ctx.solid[y * W + x] || castings(x, y) || layerAt(ctx, x, y) !== LAYER.WALL) continue;
    let shade = false;
    for (let k = 1; k <= 3 && !shade; k++) if (castings(x + toLamp * k, y + 1)) shade = true;
    if (shade) ctx.factor(x, y, 1.0, 0.3);
  } }
  /* bolts on both flanges, 6 px pitch, read by relief (ref-4 rivets_along at 107 and 121) */
  const bolts = (yv: number, xs: number, xe: number) => {
    for (let x = xs; x < xe; x += 6) {
      const hx = Math.floor((ctx.ox + x) / 2) * 2 - ctx.ox, hy = Math.floor((ctx.oy + yv) / 2) * 2 - ctx.oy;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const bx = hx + dx, by = hy + dy;
        if (!castings(bx, by)) continue;
        ink(bx, by, P.B1, 2.4, 3.4, SUB.RIVET);
      }
    }
  };
  bolts(Y(110) - th(4) + 1, X(-11), X(13));
  bolts(F - th(5) + 1, X(-10), X(12));

  /* the spindle's extension and the riser's main run on in the masonry as hidden lines */
  hiddenLine(ctx, VCX, 0, VCX, y0 - 1);
  hiddenLine(ctx, VCX + th(2) + 1, 0, VCX + th(2) + 1, y0 - 1);
  hiddenLine(ctx, X(-12), F + 3, X(-12), Math.min(H - 1, F + 15));
  hiddenLine(ctx, X(12), F + 3, X(12), Math.min(H - 1, F + 15));
};
