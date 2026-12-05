// The terrain baker (ENGINE.md 1, 2.1 section 4, 4.1; assignment 3): `Baker` and `PaintCtx`.
// For one room it writes albedo, geom, mark, the light factors (light.b, light.a), the pool
// masks, the sites and the light groups; light.r, light.g and the food maps are the light
// baker's. Stages follow the reference painters (eblib.py header, ref1_gallery.py):
//    1  geometry   the drawn solid mask on a margin of the world grid (grille slots opened),
//                  depth into wall, signed distance, normals, region (dry, ash, den)
//    2  G-buffer   brick over the back wall; openings and their ashlar; far halls in flat steps;
//                  L1 props; the machine (a registered painter, or the stand-in); the tide chart
//    3  section    every solid pixel as cut ink, hatch, hidden lines and cut lines
//    4  flora      growth points to colonies on the substrate; sites and thresholds
//    5  fixtures   rungs, chains, grates, the bore; foreground last
// A room's bake is a pure function of the world data and the door states: no bake reads another
// room's bake, and every phase comes from world px. The generator yields after each stage and each
// prop, about every 2 ms here. Node-safe: no DOM, no clock, erasable syntax only.
import {
  COLS, DIRTY, FOOD_H, FOOD_W, GEOM, H, LAYER, MARK, MAX_LIGHT_GROUPS, PAL, REGION, ROWS, TILE, TILE_ID, W,
  type Baker, type LightGroup, type Pal, type PropDef, type PropPainter, type RoomBake, type RoomDef, type Side,
  type WorldGrid,
} from '../contracts';
import { hash2, vnoise } from '../core/rng';
import { growFlora, stampBite } from './flora';
import { SUB, paintBrick, type TerrainCtx } from './materials';
import { GENERIC, markLips, openingOf, paintFixtures, paintOpening, paintOpenings, propBox, standInMachine } from './props';
import { EH, EW, MARGIN, depthIn, paintSection, pipeTileLines, signedDistance, solidKinds, writeGeom } from './section';
import { paintTideChart } from './tidechart';
import type { Opening } from './farhalls';

/** A RoomBake keeps the per-pixel substrate R2 asks for (feature in bits 0-1, material class in
 *  bits 2-3: see materials.ts SUB) since round 2: `RoomBake.substrate` in contracts, so growth
 *  seeded in play (`Baker.sprout`) can read the back plane after the bake. */
export type TerrainBake = RoomBake;

/** A blank RoomBake with every layer allocated. */
export function emptyBake(room: RoomDef): RoomBake {
  const groups: LightGroup[] = [];
  for (let g = 0; g < MAX_LIGHT_GROUPS; g++) groups.push({ kind: 'pool', side: null, from: -1, weights: [0, 0, 0], solved: false });
  return {
    room: room.id,
    albedo: new Uint8Array(W * H * 4), geom: new Uint8Array(W * H * 4),
    light: new Uint8Array(W * H * 4), mark: new Uint8Array(W * H * 4),
    food: new Uint8Array(MAX_LIGHT_GROUPS * FOOD_W * FOOD_H),
    poolMask: new Uint8Array(W * H),
    substrate: new Uint8Array(W * H),
    groups, sites: [], grateIsAsh: false, shaftShadow: [-3, 3], dirty: 0,
  };
}

const SIDES: readonly Side[] = ['N', 'E', 'S', 'W'];

/** Light groups: slots 0-2 the room's pools A-C, 3-6 bleed through the N, E, S, W edges (where the
 *  room has an exit there; weights are the light baker's), 7-11 sprouts seeded in play. */
function makeGroups(world: WorldGrid, room: RoomDef): LightGroup[] {
  const g: LightGroup[] = [];
  for (let i = 0; i < 3; i++) g.push({ kind: 'pool', side: null, from: -1, weights: [0, 0, 0], solved: false });
  for (const side of SIDES) {
    const has = room.exits.some((e) => e.side === side);
    const dc = side === 'E' ? 1 : side === 'W' ? -1 : 0, dr = side === 'S' ? 1 : side === 'N' ? -1 : 0;
    const col = room.col + dc, row = room.row + dr;
    const nb = has && col >= 0 && row >= 0 && col < 4 && row < 3 ? world.def.rooms.find((r) => r.col === col && r.row === row) : undefined;
    g.push({ kind: 'bleed', side, from: nb ? nb.index : -1, weights: [0, 0, 0], solved: false });
  }
  while (g.length < MAX_LIGHT_GROUPS) g.push({ kind: 'sprout', side: null, from: -1, weights: [0, 0, 0], solved: false });
  return g;
}

/** R5(f): the den region is the flood fill from the room's `d` tile, bounded by solids and the
 *  bore's `O` block, with the rims of the solids round it (3 px). Returns a W * H mask or null. */
function denRegion(room: RoomDef, solidPx: Uint8Array): Uint8Array | null {
  const rest = room.marks.find((m) => m.kind === 'rest');
  if (!rest) return null;
  const open = (t: number) => t !== TILE_ID.MASONRY && t !== TILE_ID.IRON && t !== TILE_ID.PIPE && t !== TILE_ID.DOOR && t !== TILE_ID.BORE;
  const seen = new Uint8Array(COLS * ROWS);
  const stack = [rest.ty * COLS + rest.tx];
  seen[stack[0]] = 1;
  while (stack.length) {
    const k = stack.pop()!;
    const tx = k % COLS, ty = (k - tx) / COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = tx + dx, ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const n = ny * COLS + nx;
      if (seen[n] || !open(room.tiles[n])) continue;
      seen[n] = 1; stack.push(n);
    }
  }
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (seen[Math.floor(y / TILE) * COLS + Math.floor(x / TILE)]) m[y * W + x] = 1;
  const out = m.slice();
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  for (let y = Math.max(0, by0 - 3); y <= Math.min(H - 1, by1 + 3); y++) for (let x = Math.max(0, bx0 - 3); x <= Math.min(W - 1, bx1 + 3); x++) {
    if (m[y * W + x] || !solidPx[y * W + x]) continue;
    let near = false;
    for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3 && !near; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && m[yy * W + xx]) near = true;
    }
    if (near) out[y * W + x] = 1;
  }
  return out;
}

export function createBaker(world: WorldGrid, seed: number): Baker {
  void seed;   // the look is the references': every hash salt is eblib's own constant
  const painters = new Map<string, PropPainter>(Object.entries(GENERIC));
  // scratch reused by every bake (a bake runs to completion before the next starts its stage 1)
  const kinds = new Uint8Array(EW * EH);
  const scratch = new Int32Array(EW * EH);
  const sd = new Float32Array(EW * EH);

  function* bakeRoom(room: RoomDef): Generator<number, RoomBake, void> {
    const b: TerrainBake = emptyBake(room);
    b.groups = makeGroups(world, room);
    const ox = room.col * W, oy = room.row * H;
    const upper = room.row === 0;
    const solid = new Uint8Array(W * H);
    const depth = new Int8Array(W * H);
    const hidden = new Uint8Array(W * H);
    const opening = new Uint8Array(W * H);
    const claimed = new Uint8Array(W * H);
    let base = true;

    /* 1. geometry */
    const slots = room.props.filter((p) => p.kind === 'grille').map((p) => propBox(p));
    solidKinds(world, room, slots, kinds);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) solid[y * W + x] = kinds[(y + MARGIN) * EW + x + MARGIN] ? 1 : 0;
    yield 0.02;   // round 2 (PF4): no single step past 2 ms
    depthIn(kinds, depth, scratch);
    yield 0.05;
    for (const _ of signedDistance(kinds, sd)) yield 0.1;
    for (const _ of writeGeom(kinds, sd, b.geom)) yield 0.15;
    yield 0.2;

    const den = room.lut === 'den' ? denRegion(room, solid) : null;
    const regionOf = room.lut === 'ash' ? REGION.ASH : room.lut === 'dry' ? REGION.DRY
      : den ? (upper ? REGION.ASH : REGION.DRY) : REGION.DEN;
    const albedo = b.albedo, geom = b.geom, mark = b.mark, light = b.light;
    for (let i = 0; i < W * H; i++) {
      const reg = den && den[i] ? REGION.DEN : regionOf;
      geom[i * 4 + 3] = (reg << GEOM.REGION_SHIFT) | (solid[i] ? LAYER.SOLID : LAYER.WALL);
      light[i * 4 + 2] = 100; light[i * 4 + 3] = 255;
      b.poolMask[i] = 0xff;
    }

    const ctx: TerrainCtx = {
      room, ox, oy, bake: b, solid, substrate: b.substrate, depth, hidden, opening, claimed, upper,
      surface(x, y, rgb, height, layer, flags = 0) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        x |= 0; y |= 0;
        const i = y * W + x;
        if (solid[i] && layer < LAYER.SOLID) return;
        const o = i * 4;
        // Round 2 (AD4): a far hall now stands behind machines and near piers. Its pixels take no
        // light (factor 0); a nearer surface painted over one takes light again (a painter that
        // wants another factor sets it after this, as every painter does).
        if (layer !== LAYER.FAR && (geom[o + 3] & GEOM.LAYER_MASK) === LAYER.FAR && (mark[o + 3] & MARK.FAR_STEP)) {
          light[o + 2] = 100; light[o + 3] = 255;
        }
        albedo[o] = (rgb >> 16) & 255; albedo[o + 1] = (rgb >> 8) & 255; albedo[o + 2] = rgb & 255;
        albedo[o + 3] = height < 0 ? 0 : height > 255 ? 255 : height | 0;
        let f = flags & (GEOM.FLAT | GEOM.OVER | GEOM.COPPER);
        if (layer === LAYER.FAR || layer === LAYER.MACHINE) f |= GEOM.FLAT;
        geom[o + 3] = (geom[o + 3] & 0xc0) | (layer & GEOM.LAYER_MASK) | f;
        mark[o] = 0; mark[o + 1] = 0; mark[o + 2] = 0; mark[o + 3] = 0;
        const mat = b.substrate[i] & SUB.MAT_MASK;
        if (layer === LAYER.MACHINE && mat !== SUB.MAT_IRON && mat !== SUB.MAT_COPPER) b.substrate[i] = SUB.MAT_IRON;
        else if (layer === LAYER.FAR) b.substrate[i] = 0;
        if (!base) claimed[i] = 1;
      },
      exact(x, y, pal: Pal, flags = 0) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const o = ((y | 0) * W + (x | 0)) * 4;
        mark[o] = pal + 1; mark[o + 1] = 0; mark[o + 2] = 0; mark[o + 3] = flags & 255;
        const c = PAL[pal];
        albedo[o] = c >> 16; albedo[o + 1] = (c >> 8) & 255; albedo[o + 2] = c & 255;
        if (!base) claimed[(y | 0) * W + (x | 0)] = 1;
      },
      factor(x, y, all, organ) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const o = ((y | 0) * W + (x | 0)) * 4;
        light[o + 2] = Math.max(0, Math.min(255, Math.round(all * 100)));
        light[o + 3] = Math.max(0, Math.min(255, Math.round(organ * 255)));
      },
      maskPool(x, y, bits) {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        b.poolMask[(y | 0) * W + (x | 0)] = bits & 255;
      },
      hash: (wx, wy, salt) => hash2(wx, wy, salt),
      noise: (wx, wy, salt) => vnoise(wx, wy, salt),
    };

    yield 0.205;

    /* 2. G-buffer: the back wall, openings, far halls */
    // four bands of rows, one a step (round 2, PF4: a half frame of brick ran to 3.5 ms here)
    for (let k = 0; k < 4; k++) {
      paintBrick(ctx, 0, (k * H) / 4, W - 1, ((k + 1) * H) / 4 - 1);
      if (k < 3) yield 0.21 + 0.03 * k;
    }
    base = false;
    yield 0.3;
    const openings: Opening[] = [];
    for (const p of room.props) {
      const op = openingOf(p);
      if (!op) continue;
      openings.push(op);
      paintOpening(ctx, op, p.layer <= LAYER.MACHINE ? LAYER.WALL : p.layer);
    }
    yield 0.35;
    yield* paintOpenings(ctx, room, openings, upper || room.lut === 'ash');
    yield 0.4;

    // props by layer, file order inside a layer: L1 fittings, then the machine and L2 props.
    // Round 2 (PF4, R13 "no single bake step longer than 2 ms"): a painter may be a generator
    // function (a heavy machine painter yields every few rows); the baker runs it a step at a time
    // and yields between its steps. Every other painter is one call, as before.
    const call = function* (p: PropDef, at: number): Generator<number, void, void> {
      const painter = p.kind === 'machine' ? painters.get(`machine:${p.args.kind ?? ''}`) ?? standInMachine : painters.get(p.kind);
      if (!painter) return;
      const r = (painter as (c: TerrainCtx, q: PropDef) => unknown)(ctx, p);
      if (r && typeof (r as Iterator<unknown>).next === 'function') for (const _ of r as Iterable<unknown>) yield at;
    };
    for (const layer of [LAYER.WALL, LAYER.MACHINE]) {
      for (const p of room.props) {
        if (p.layer !== layer || p.kind === 'arch' || p.kind === 'bay' || p.kind === 'farhall') continue;
        const at = 0.4 + 0.2 * (layer === LAYER.MACHINE ? 1 : 0.5);
        yield* call(p, at);
        yield at;
      }
    }
    for (const p of room.props) if (p.layer !== LAYER.WALL && p.layer !== LAYER.MACHINE && p.layer !== LAYER.FRONT && p.kind !== 'farhall') { yield* call(p, 0.6); yield 0.6; }
    yield* paintTideChart(ctx, room);
    yield 0.65;

    /* 3. section */
    pipeTileLines(ctx, room);
    paintSection(ctx, kinds);
    yield 0.75;

    /* 4. flora */
    markLips(ctx);
    yield 0.8;
    b.sites = yield* growFlora(ctx, room);
    yield 0.9;

    /* 5. fixtures, then the foreground over everything */
    paintFixtures(ctx, room);
    yield 0.92;
    for (const p of room.props) if (p.layer === LAYER.FRONT) { yield* call(p, 0.95); yield 0.95; }

    // GEOM.COPPER (R2) follows the substrate: every pixel a painter marked copper says so in geom,
    // whether or not it passed the flag to surface() (integration, assignment 15)
    for (let i = 0; i < W * H; i++) if ((b.substrate[i] & SUB.MAT_MASK) === SUB.MAT_COPPER) b.geom[i * 4 + 3] |= GEOM.COPPER;
    // MARK.IRON (round 2, R12 "what amber shows") follows the substrate the same way, on every
    // surface that is lit normally (an exact pixel keeps its own flags). Nothing reads it yet: the
    // picture builder's organ ramp does (rounds/round-2-interfaces.md section 13).
    for (let i = 0; i < W * H; i++) if ((b.substrate[i] & SUB.MAT_MASK) === SUB.MAT_IRON && b.mark[i * 4] === 0) b.mark[i * 4 + 3] |= MARK.IRON;

    const grilles = room.props.filter((p) => p.kind === 'grille');
    b.grateIsAsh = grilles.some((p) => p.args.light === 'ash')
      || (!grilles.some((p) => p.args.light === 'stone') && (room.lut === 'ash' || upper));
    b.dirty = DIRTY.ALBEDO | DIRTY.GEOM | DIRTY.LIGHT | DIRTY.MARK;
    yield 1;
    return b;
  }

  return {
    register(kind, painter) { painters.set(kind, painter); },
    bake: bakeRoom,
    stampBite(bake, x, y, r) { stampBite(bake, x, y, r); },
    // Round 2 (EB8, R13) stub: a colony seeded in play is not painted yet. Lane B (bake/flora.ts)
    // paints it on bake.substrate; see contracts `Baker.sprout` and round-2-interfaces.md section 10.
    sprout(room, bake, site) { void room; void bake; void site; return false; },
  };
}
