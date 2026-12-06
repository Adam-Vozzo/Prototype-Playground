// The drum screen (r30 Screen House; WORLD.md 3 r30 "Dominant light" and "Machine", RULINGS R12
// "bead-strings in dry rooms need their leak drawn", R13 "Stand-ins", WD1: "r30's drum must not be
// a spoked ring like r20's flywheel"). A jammed rotating water screen, seen from the side, its axis
// across the picture: a cylinder of wire mesh 120 px long, not a wheel. Parts:
//   - the drum: mesh in flat steps that darken round the cylinder (lit crown, dark belly), carried
//     on longitudinal frame bars whose spacing closes toward the crown and the belly (the curve),
//     three hoops and the two end rings, each riveted at 6 px; one mesh panel torn out (the jam),
//     the drum's dark inside showing through it, a bent bar hanging from its edge;
//   - the west end plate seen a little from the side (a narrow ellipse with its rim and boss) and
//     the east end's ring gear, its teeth along the rim: the drive;
//   - the axle through both ends into a bearing block on each trestle; two A-frame trestles of
//     plate iron standing on the floor;
//   - the spray pipe over the crown along row 2, copper, with a leak flange at each of the room's
//     three `!` points: the leak the bead-strings hang from (R12).
// Geometry: `cx`, `cy`, `r` (tiles) give the drum's centre and half-length (r x 5 px); its radius is
// that less a tile. Growth (r30.room): `+` (24,6), (35,11) on the hoops and crown bar, (19,24),
// (28,25), (34,26) on the lower hoops, end ring and belly bar, each within 16 px of heads.
// Upper-works iron (#66503f). Node-safe, erasable syntax only.
import { GEOM, H, TILE, W, type PaintCtx, type PropDef, type PropPainter } from '../../contracts';
import { COL, SUB, hByte, hiddenLine, linRgb, setSub } from '../materials';
import { head, iron, type Mask } from './draw';

const IRON = COL.IRON_UPPER;

export const paint: PropPainter = function* (ctx: PaintCtx, p: PropDef) {
  let rowTick = 0;   // round 2 (PF4): yield every 8 rows of a pixel loop, so no bake step runs past 2 ms
  const x0 = p.x * TILE, y0 = p.y * TILE, x1 = (p.x + p.w) * TILE - 1, y1 = (p.y + p.h) * TILE - 1;
  const cA = Number(p.args.cx), cB = Number(p.args.cy), rA = Number(p.args.r);
  const hasC = Number.isFinite(cA) && Number.isFinite(cB) && Number.isFinite(rA);
  const CX = hasC ? cA * TILE + 2.5 : (x0 + x1 + 1) / 2;
  const CY = hasC ? cB * TILE + 2.5 : (y0 + y1 + 1) / 2;
  const HL = hasC ? rA * TILE : (x1 - x0 + 1) / 2 - 12;             // half-length along the axis
  const R = hasC ? rA * TILE - 12 : Math.min(HL, (y1 - y0 + 1) / 2) - 6;   // drum radius (as seen: half-height)
  const DX0 = Math.round(CX - HL), DX1 = Math.round(CX + HL);       // drum ends
  const EW = 7;                                                    // the west end plate's half-width (foreshortened)
  const put = (x: number, y: number, k: number, h: number) => iron(ctx, x, y, k, h, undefined, IRON);
  const rivet = (x: number, y: number, on: Mask | null) => head(ctx, x, y, on, IRON);

  /* the floor under the drum (first solid under its middle), for the trestles' feet */
  let floorY = Math.round(CY + R);
  while (floorY < H - 1 && !ctx.solid[floorY * W + Math.round(CX)]) floorY++;

  // a point on the drum's side: v = (y - CY) / R in -1..1, the angle round the cylinder
  const theta = (y: number) => Math.asin(Math.max(-1, Math.min(1, (y + 0.5 - CY) / R)));
  // seen a little from the west: every circle round the axis is an ellipse, its front half bulging east
  const bulge = (y: number) => Math.round(EW * Math.cos(theta(y)));
  const drum: Mask = (x, y) => Math.abs(y + 0.5 - CY) < R && x >= DX0 + bulge(y) && x <= DX1 + bulge(y);
  // longitudinal bars at equal angles round the drum: their rows close up toward crown and belly
  const BARS: number[] = [];
  for (let k = -2; k <= 2; k++) BARS.push(Math.round(CY + R * Math.sin((k * Math.PI) / 5.4)));
  const onBar = (y: number) => BARS.some((b) => y >= b - 1 && y <= b + 1);
  const HOOPS = [DX0, DX0 + Math.round(HL * 0.62), Math.round(CX + HL * 0.38) - 1, DX1 - 3];   // end ring, two hoops, end ring
  const HW = 4;
  const onHoopAt = (x: number, y: number) => HOOPS.some((h) => x - bulge(y) >= h && x - bulge(y) < h + HW);
  // the torn panel: between the two middle hoops, under the crown bar
  const TX0 = HOOPS[1] + HW + 3, TX1 = HOOPS[2] - 3;
  const TY0 = BARS[1] + 2, TY1 = BARS[2] - 2;
  const torn: Mask = (x, y) => x - bulge(y) >= TX0 && x - bulge(y) <= TX1 && x >= 0 && y >= TY0 && y <= TY1
    && !(y > TY1 - 6 && x > TX1 - 9 + ((y * 3) % 4)) && !(y < TY0 + 4 && x < TX0 + 5 - (y - TY0));

  /* 1. the drum's side: mesh in flat value steps round the cylinder, bars, hoops, end rings */
  for (let y = Math.floor(CY - R); y <= Math.ceil(CY + R); y++) { if ((++rowTick & 7) === 0) yield; for (let x = DX0; x <= DX1 + EW; x++) {
    if (!drum(x, y)) continue;
    const t = theta(y);                                           // -pi/2 crown .. pi/2 belly
    const step = t < -0.95 ? 1.55 : t < -0.35 ? 1.3 : t < 0.45 ? 1.1 : t < 1.0 ? 0.95 : 0.75;
    const wx = ctx.ox + x, wy = ctx.oy + y;
    const hoop = onHoopAt(x, y), bar = onBar(y);
    let k: number, h: number;
    if (hoop) {
      const xs = x - bulge(y), hs = HOOPS.find((v) => xs >= v && xs < v + HW)!;
      k = (xs === hs ? 2.0 : xs === hs + HW - 1 ? 0.6 : 1.3) * (0.75 + 0.25 * step); h = 2.6;
    } else if (bar) {
      const b = BARS.find((v) => y >= v - 1 && y <= v + 1)!;
      k = (y === b - 1 ? 2.0 : y === b + 1 ? 0.55 : 1.25) * (0.75 + 0.25 * step); h = 2.3;
    } else if (torn(x, y)) {
      k = 0.22; h = 0.2;                                          // the drum's inside, through the tear
    } else {
      const wire = ((wx % 3) + 3) % 3 === 0 || ((wy % 3) + 3) % 3 === 0;   // woven mesh, 3 px
      k = step * (wire ? 1.0 : 0.8); h = wire ? 1.2 : 0.8;
    }
    put(x, y, k, h);
  } }
  // the bent bar hanging from the tear's lower edge (a fallen thing: it may lean)
  for (let i = 0; i < 16; i++) {
    const x = Math.round(TX0 + 6 + i * 0.55), y = TY1 - 2 + i;
    put(x, y, 1.7, 2.4); put(x + 1, y, 0.6, 2.0);
  }

  /* 2. the west end plate, seen a little from the side: a narrow ellipse with rim and boss */
  for (let y = Math.floor(CY - R); y <= Math.ceil(CY + R); y++) { if ((++rowTick & 7) === 0) yield; for (let x = DX0 - EW; x < DX0 + EW; x++) {
    const u = (x + 0.5 - DX0) / EW, v = (y + 0.5 - CY) / R;
    const d = Math.hypot(u, v);
    if (d >= 1 || drum(x, y)) continue;
    const rim = d >= 0.86, boss = Math.hypot(u * EW, v * R) < 5;
    put(x, y, rim ? (v < 0 ? 1.9 : 1.0) : boss ? 1.6 : 0.6, rim ? 2.6 : boss ? 2.4 : 1.2);
  } }
  /* 2b. the east end's ring gear: square teeth along the end ring's outer edge */
  for (let y = Math.floor(CY - R) + 2; y <= Math.ceil(CY + R) - 2; y++) { if ((++rowTick & 7) === 0) yield;
    const wy = ctx.oy + y;
    if (((wy % 4) + 4) % 4 >= 2) continue;
    const v = (y + 0.5 - CY) / R;
    const reach = Math.round(3 * Math.sqrt(Math.max(0, 1 - v * v)));
    const ex = DX1 + bulge(y);
    for (let x = ex + 1; x <= ex + reach; x++) put(x, y, v < 0 ? 1.9 : 1.1, 2.6);
  }

  /* 3. axle, bearing blocks and trestles */
  const AY = Math.round(CY);
  const trestle = (ax: number) => {
    // bearing block on the axle
    for (let y = AY - 5; y <= AY + 5; y++) { for (let x = ax - 6; x <= ax + 6; x++) {
      const d = Math.hypot(x + 0.5 - ax, y + 0.5 - AY);
      put(x, y, d < 2 ? 0.3 : d < 4 ? 1.8 : y === AY - 5 ? 2.0 : x === ax + 6 ? 0.5 : 1.1, d < 4 ? 2.8 : 2.2);
    } }
    // two raking legs from under the block to the floor
    for (let y = AY + 6; y < floorY; y++) {
      const t = (y - AY - 6) / Math.max(1, floorY - AY - 6), spread = 3 + 9 * t;
      for (const sx of [-1, 1]) {
        const lx = Math.round(ax + sx * spread);
        for (let x = lx - 2; x <= lx + 2; x++) put(x, y, x === lx - 2 ? 1.8 : x === lx + 2 ? 0.5 : 1.0, 2.0);
      }
      if (y === Math.round(AY + 6 + (floorY - AY - 6) * 0.55)) for (let x = Math.round(ax - spread); x <= Math.round(ax + spread); x++) { put(x, y, 1.7, 2.0); put(x, y + 1, 0.9, 1.6); }
    }
    // feet
    for (let y = floorY - 3; y < floorY; y++) { for (let x = ax - 15; x <= ax + 15; x++) {
      if (Math.abs(x - ax) < 8) continue;
      put(x, y, y === floorY - 3 ? 1.9 : 1.1, 2.2);
    } }
    rivet(ax - 4, AY + 2, null); rivet(ax + 3, AY + 2, null);
    hiddenLine(ctx, ax - 12, floorY, ax - 12, Math.min(H - 1, floorY + 12));
    hiddenLine(ctx, ax + 12, floorY, ax + 12, Math.min(H - 1, floorY + 12));
  };
  for (let x = DX0 - EW - 10; x <= DX1 + 10; x++) {
    if (x > DX0 - EW && x < DX1 + EW + 4 && !(x >= DX0 - EW && x < DX0)) continue;   // the axle shows only outside the drum
    for (let y = AY - 2; y <= AY + 2; y++) { if ((++rowTick & 7) === 0) yield; put(x, y, y === AY - 2 ? 1.9 : y === AY + 2 ? 0.5 : 1.15, 2.6); }
  }
  trestle(DX0 - EW - 8);
  trestle(DX1 + EW + 7);

  /* 4. rivets: down every hoop and end ring at 6 px, along every bar at 6 px clear of the hoops */
  const hoopM: Mask = (x, y) => drum(x, y) && onHoopAt(x, y);
  for (const hx of HOOPS) for (let y = Math.ceil(CY - R) + 3; y < CY + R - 3; y += 6) rivet(hx + 1 + bulge(y), y, hoopM);
  const barM: Mask = (x, y) => drum(x, y) && onBar(y) && !onHoopAt(x, y);
  for (const b of BARS) for (let x = DX0 + 7; x < DX1 - 4; x += 6) {
    const xb = x + bulge(b);
    if (HOOPS.some((h) => Math.abs(x - h - 1) < 4)) continue;
    rivet(xb, b - 1, barM);
  }

  /* 5. the spray pipe over the crown, along the first open row, with a leak at each `!` */
  const strings = ctx.room.marks.filter((m) => m.kind === 'string');
  if (strings.length) {
    let py = 0;
    while (py < H - 1 && ctx.solid[py * W + Math.round(CX)]) py++;
    const PY0 = py, PY1 = py + 4;
    const sx0 = Math.min(...strings.map((m) => m.tx * TILE)) - 14, sx1 = Math.max(...strings.map((m) => m.tx * TILE + 4)) + 14;
    const copper = (x: number, y: number, k: number, h: number) => {
      if (x < 0 || y < 0 || x >= W || y >= H || ctx.solid[y * W + x]) return;
      ctx.surface(x, y, linRgb(COL.COPPER.r * k, COL.COPPER.g * k, COL.COPPER.b * k), hByte(h), 2);
      setSub(ctx, x, y, SUB.NONE, SUB.MAT_COPPER);
      ctx.bake.geom[(y * W + x) * 4 + 3] |= GEOM.COPPER;
      ctx.factor(x, y, 1.5, 0.8);
    };
    for (let y = PY0; y <= PY1; y++) { if ((++rowTick & 7) === 0) yield; for (let x = sx0; x <= sx1; x++) copper(x, y, y === PY0 ? 1.5 : y >= PY1 - 1 ? 0.5 : 1.0, 2.0); }
    for (const m of strings) {
      const lx = m.tx * TILE + 2;
      for (let y = PY0 - 1; y <= PY1 + 2; y++) { if ((++rowTick & 7) === 0) yield; for (let x = lx - 2; x <= lx + 2; x++) copper(x, y, y === PY0 - 1 ? 1.6 : 1.15, 2.6); }
    }
    // the pipe's brackets: two straps up into the roof
    for (const bx of [sx0 + 4, sx1 - 6]) for (let y = PY0; y <= PY1 + 1; y++) for (let x = bx; x < bx + 2; x++) put(x, y, 1.5, 2.4);
    // it comes in from the east wall's main as a hidden pair
    hiddenLine(ctx, sx1 + 1, PY0 - 2, W - 1, PY0 - 2);
  }
};
