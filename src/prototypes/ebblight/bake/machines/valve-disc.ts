// The fallen valve disc (r02 Low Beds; ref-6, ref6_beds.py stage 1 "L2: the machine" and stage 2;
// WORLD.md r02: "a fallen valve disc 115 px across lying half-buried across beds B and C", L2).
// Round 2 (AD7): redrawn to ref-6's model. Round 1 drew a bar across the full diameter and a hub,
// which read as a wheel; ref-6 locks a plain plate: "a plain face with a stiffening ring: a plate,
// never a wheel". Read from the rim in, all stepped flat iron:
//   - the cast rim (the outer 0.115 of the radius), raised and lit;
//   - the bronze seat ring just inside it (verdigris, copper on the substrate);
//   - a plain face, and on it the stiffening ring at 0.53-0.60 of the radius;
//   - the boss (0.21) and its dark hub (0.075);
//   - the stem nut on the crown with the stem sheared off, bent over as it fell, and a guide lug
//     (ear) standing out at each side;
//   - bolt circles of 56 round the rim, 30 round the stiffening ring and 10 round the boss.
// The disc is an ellipse (ref-6: 57.5 x 53 px half-axes) turned -0.17 rad, as it leans on the back
// wall; its width is the prop box's (r02: 115 px) and its crown sits under the box top. The beds,
// which are play-plane solids, bury its lower part. Plate iron (L2, FLAT), iron or copper on the
// substrate, rivet heads on the substrate, light factors 1.5 for every family and 0.8 of the
// organ. Node-safe, erasable syntax only.
import { GEOM, H, LAYER, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, SUB, hByte, linRgb, setSub, type Lin } from '../materials';

const IRON = COL.IRON;                 // eblib '#59656b'
const BRONZE = COL.COPPER;             // eblib '#3f9a7c'
const ALL = 1.5, ORGAN = 0.8;
const ROT = -0.17, ASPECT = 53 / 57.5;

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1;
  const RX = (x1 - x0 + 1) / 2, RY = RX * ASPECT;
  const CX = (x0 + x1 + 1) / 2;
  // the crown: the stem nut reaches 1.16 x RY above the centre, the bent stem to 1.36; keep the nut
  // inside the box and let the bent stem stand a little above it
  const CY = y0 + 2 + RY * 1.18;
  const c = Math.cos(ROT), s = Math.sin(ROT);
  const uv = (x: number, y: number): [number, number] => [((x - CX) * c + (y - CY) * s) / RX, (-(x - CX) * s + (y - CY) * c) / RY];
  const toXY = (u: number, v: number): [number, number] => [CX + u * RX * c - v * RY * s, CY + u * RX * s + v * RY * c];

  const put = (x: number, y: number, col: Lin, k: number, h: number, copper: boolean, feature: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
    ctx.surface(x, y, linRgb(col.r * k, col.g * k, col.b * k), hByte(h), LAYER.MACHINE);
    setSub(ctx, x, y, feature, copper ? SUB.MAT_COPPER : SUB.MAT_IRON);
    if (copper) ctx.bake.geom[(y * W + x) * 4 + 3] |= GEOM.COPPER;
    ctx.factor(x, y, ALL, ORGAN);
  };

  const ext = RX * 1.45;
  for (let y = Math.max(0, Math.floor(CY - ext)); y <= Math.min(H - 1, Math.ceil(CY + ext)); y++) { if ((++rowTick & 7) === 0) yield;
    for (let x = Math.max(0, Math.floor(CX - ext)); x <= Math.min(W - 1, Math.ceil(CX + ext)); x++) {
      const [du, dv] = uv(x + 0.5, y + 0.5);
      const dn = Math.hypot(du, dv);
      const disc = dn < 1.0;
      const nut = Math.abs(du) < 0.15 && dv > -1.16 && dv <= -0.93;
      const stem = Math.abs(du + (dv + 1.16) * 0.25) < 0.045 && dv > -1.36 && dv <= -1.16;   // sheared, bent over as it fell
      const ears = Math.abs(du) > 0.96 && Math.abs(du) < 1.10 && Math.abs(dv) < 0.30;
      if (!disc && !nut && !stem && !ears) continue;
      if (disc) {
        const rim = dn >= 0.885, seat = dn >= 0.80 && dn < 0.845, inner = dn >= 0.53 && dn < 0.60;
        const boss = dn < 0.21, hub = dn < 0.075;
        if (seat) { put(x, y, BRONZE, 0.75, 1.0, true, SUB.NONE); continue; }
        let k = 0.85;
        if (inner) k = 1.9;
        if (rim) k = 2.0;
        if (boss) k = 1.5;
        if (hub) k = 0.35;
        const h = (rim || inner ? 2.4 : 1.0) + (boss ? 1.2 : 0) - (hub ? 1.0 : 0);
        put(x, y, IRON, k, h, false, SUB.NONE);
        continue;
      }
      if (nut) put(x, y, IRON, 1.5, 2.4, false, SUB.NONE);
      else if (ears) put(x, y, IRON, 1.15, 2.4, false, SUB.NONE);
      else put(x, y, IRON, 1.2, 1.0, false, SUB.NONE);
    }
  }

  /* bolts: 2 x 2 heads on the even world lattice (ref-6 heads()), on the disc, never on the hub */
  const head = (fx: number, fy: number) => {
    const hx = Math.floor((ctx.ox + Math.round(fx)) / 2) * 2 - ctx.ox, hy = Math.floor((ctx.oy + Math.round(fy)) / 2) * 2 - ctx.oy;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = hx + dx, y = hy + dy;
      const [du, dv] = uv(x + 0.5, y + 0.5), dn = Math.hypot(du, dv);
      if (dn >= 1 || dn < 0.075) continue;
      put(x, y, IRON, 1.4, 3.2, false, SUB.RIVET);
    }
  };
  for (let i = 0; i < 56; i++) { const a = (2 * Math.PI * i) / 56; const [hx, hy] = toXY(0.94 * Math.cos(a), 0.94 * Math.sin(a)); head(hx, hy); }
  for (let i = 0; i < 30; i++) { const a = (2 * Math.PI * i) / 30 + 0.1; const [hx, hy] = toXY(0.565 * Math.cos(a), 0.565 * Math.sin(a)); head(hx, hy); }
  for (let i = 0; i < 10; i++) { const a = (2 * Math.PI * i) / 10 + 0.2; const [hx, hy] = toXY(0.15 * Math.cos(a), 0.15 * Math.sin(a)); head(hx, hy); }
};
