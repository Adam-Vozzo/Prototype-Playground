// `LightField` (ENGINE.md 2.1 contract 11, 4.1; assignment 5): the CPU copy of the light on
// screen, what the animals' senses read.
//   Visible room (attached bake): ambient from light.r, grate from light.g, food from the baked
//   maps x the group gains (0.25 + 0.75 x biomass, bleed included) cut by POOL_CUTS: the same bytes
//   the GPU samples. Other rooms: a coarse estimate from world data and pool biomass only (ambient
//   and the banded shaft at tile centres, each pool a falloff from its centre with a tile line of
//   sight), so background bakes can never change the sim (ENGINE.md 5.1 rule 4).
//   Lamps everywhere: the player's organ (r = 16 + 40 x glow, HERO_CUTS, tile line of sight) and
//   the gut lamps of real grazers (GUT_CUTS, r 7 to 10, tile line of sight), taken into the food
//   family with max as the composite does.
//   Round 2 polish (RULINGS R15, "every light stops at the line"): the food family is cut at the
//   line here as on the screen. A point more than WET_PX under its line takes no pool and no gut
//   lamp (a body riding the line, its middle a pixel or two under it, still reads the light over
//   the line, as the pipeline lets an organ at the surface light the air). The organ's own cut
//   (R12) is the pipeline's; its light here is as round 2 left it.
//   Round 3 (RULINGS R16, "a pool dims as its colony drowns"): in the visible room each group's
//   gain takes the share of its emitters still in air, exactly as the screen's does
//   (gfx/airshare.ts holds the same rule: ENGINE.md 1 allows no import across owners). Other
//   rooms keep the coarse estimate, which knows no emitters.
// Units: every family is its banded intensity (what the composite cuts to before colour), and
// `at` is ambient x 0.13 (the art bible's scalar near 0.13, so unlit air reads about 0.07, under
// the senses' 0.1 darkness cut) + grate + food + amber. Node-safe: no DOM, no clock.
import {
  COLS, FOOD_H, FOOD_W, H, LIGHT, MAP_COLS, MAP_ROWS, MARK, MAX_BODIES, MAX_LIGHT_GROUPS, P, ROOM_COUNT, ROWS, SPECIES,
  SURF_COLS, TILE, TILE_ID, W,
  type CreatureStore, type Ecology, type LightField, type RoomBake, type RoomDef, type RoomWater, type Water, type WorldGrid,
} from '../contracts';
import { hash2 } from '../core/rng';
import {
  AMB_CODE, DROWNED_CODE, simAmbientK, ambientAt, ambientHalls, ambientLine, band, lightOccluders, lineOfSight, shaftAt, shaftSources, type ShaftSource,
} from './lightbake';

/** Scale of the ambient scalar map (art bible section 4: "a cool scalar map, about 0.13"). */
const AMBIENT_K = 0.13;
/** Gut lamp radius by species (CREATURES.md: Float r 8, Stud r 7, Caisson r 10). Hunters cast nothing. */
const GUT_R: Readonly<Record<number, number>> = { [SPECIES.FLOAT]: 8, [SPECIES.STUD]: 7, [SPECIES.CAISSON]: 10 };
/** Coarse pool: peak and reach of one pool centre's light off-screen (POOL_VALS[3], a wall pool's
 *  reach plus its colony). */
const COARSE_PEAK = 0.58, COARSE_REACH = 48;
/** R15: how far under its line a point still reads the light above it (gfx/pipeline.ts SURFACE_PX). */
const WET_PX = 4;

/* ---------- round 3 (R16): the share of each group's emitters in air (eblib.air_share) ---------- */

/** bake/flora.ts stringLength, repeated as in light/lightbake.ts. */
const stringLen = (wx: number, wy: number): number => 20 + Math.floor(hash2(wx, wy, 73) * 26);

interface AirShare { readonly share: Float32Array; update(bake: RoomBake, ox: number, oy: number, water: RoomWater): void }

/** One gain per emitter group: its dry emitter pixels over its emitter pixels. The emitters are the
 *  baked flora of the group's sites (every E pixel of the mark layer) and its strings' beads as
 *  they hang at the bake; "under" is a wet tile whose body's level stands above the pixel. The
 *  table is built again when the bake, its site list or its lit sprouts change, the shares when a
 *  body's level crosses a pixel or the bodies change. A group without emitters (a bleed) keeps 1. */
function createAirShare(): AirShare {
  const share = new Float32Array(MAX_LIGHT_GROUPS).fill(1);
  let ex = new Int16Array(1024), ey = new Int16Array(1024);
  const start = new Int32Array(MAX_LIGHT_GROUPS + 1);
  const count = new Int32Array(MAX_LIGHT_GROUPS);
  const siteGroup = new Int8Array(256);
  let tableBake: RoomBake | null = null, tableMark: Uint8Array | null = null, tableSig = -1;
  const key = new Int32Array(MAX_BODIES + 2).fill(-0x7fffffff);

  function scan(bake: RoomBake, ox: number, oy: number, store: boolean): void {
    const m = bake.mark, geom = bake.geom;
    count.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      const g = siteGroup[m[o + 1]];
      if (g < 0 || (m[o + 3] & MARK.FAR_STEP)) continue;
      const pal = m[o] - 1;
      if (pal < P.E1 || pal > P.E4) continue;
      if (store) { const k = start[g] + count[g]; ex[k] = x; ey[k] = y; }
      count[g]++;
    }
    for (const s of bake.sites) {
      if (s.kind !== 'string' || s.group < 0 || s.group >= MAX_LIGHT_GROUPS) continue;
      const ax = s.tx * TILE + 2, ay = s.ty * TILE;
      const len = stringLen(ox + ax, oy + ay);
      for (let d = 4; d <= len; d += 4) {
        const y = Math.min(ay + d, ay + len);
        if (y >= H || geom[(y * W + ax) * 4 + 2] <= 128) break;
        if (store) { const k = start[s.group] + count[s.group]; ex[k] = ax; ey[k] = y; }
        count[s.group]++;
      }
    }
  }
  function build(bake: RoomBake, ox: number, oy: number): void {
    siteGroup.fill(-1);
    for (const s of bake.sites) if (s.index + 1 < siteGroup.length && s.group >= 0 && s.group < MAX_LIGHT_GROUPS) siteGroup[s.index + 1] = s.group;
    scan(bake, ox, oy, false);
    let total = 0;
    for (let g = 0; g < MAX_LIGHT_GROUPS; g++) { start[g] = total; total += count[g]; }
    start[MAX_LIGHT_GROUPS] = total;
    if (total > ex.length) { ex = new Int16Array(total * 2); ey = new Int16Array(total * 2); }
    scan(bake, ox, oy, true);
  }

  const lvlSeen = new Float32Array(MAX_BODIES).fill(NaN);
  let sproutSeen = -1;
  return {
    share,
    // PF: this runs for every food-light read, so the common case is a handful of compares
    update(bake, ox, oy, water) {
      // the bake's emitters change with its arrays, its sites, or a sprout coming to shine
      const groups = bake.groups;
      let sprouts = 0;
      for (let g = 7; g < groups.length; g++) if (groups[g].solved) sprouts |= 1 << g;
      const sig = bake.sites.length * 4096 + sprouts;
      let fresh = false;
      if (bake !== tableBake || bake.mark !== tableMark || sig !== tableSig || sprouts !== sproutSeen) {
        build(bake, ox, oy); tableBake = bake; tableMark = bake.mark; tableSig = sig; sproutSeen = sprouts; fresh = true;
      }
      const lvl = water.level;
      let moved = fresh || key[0] !== water.room || key[1] !== water.version;
      for (let b = 0; b < MAX_BODIES; b++) {
        const l = lvl[b];
        if (l !== lvlSeen[b] && (l === l || lvlSeen[b] === lvlSeen[b])) { lvlSeen[b] = l; moved = true; }
      }
      if (!moved) return;
      // a level moved: did it cross a pixel?
      let same = !fresh && key[0] === water.room && key[1] === water.version;
      for (let b = 0; b < MAX_BODIES; b++) {
        const l = lvl[b];
        const q = l === l ? Math.max(-4, Math.min(H + 4, Math.floor(l))) : -99;
        if (key[b + 2] !== q) { key[b + 2] = q; same = false; }
      }
      if (same) return;
      key[0] = water.room; key[1] = water.version;
      const body = water.body;
      for (let g = 0; g < MAX_LIGHT_GROUPS; g++) {
        const a = start[g], n = start[g + 1] - a;
        if (n === 0) { share[g] = 1; continue; }
        let dry = 0;
        for (let k = a; k < a + n; k++) {
          const y = ey[k];
          const b = body[((y / TILE) | 0) * COLS + ((ex[k] / TILE) | 0)];
          if (b === 0 || b > MAX_BODIES || key[b + 1] === -99 || y <= key[b + 1]) dry++;
        }
        share[g] = dry / n;
      }
    },
  };
}

interface Coarse { version: number; amb: Float32Array; grate: Float32Array; pools: Float64Array; poolN: number }

export function createLightField(world: WorldGrid, store: CreatureStore, eco: Ecology, water: () => Water | null): LightField {
  let room = -1, bake: RoomBake | null = null, ox = 0, oy = 0;
  const gains = new Float32Array(MAX_LIGHT_GROUPS);
  const occ = new Uint8Array(world.tiles.length);
  let occVersion = -1;
  let sources: ShaftSource[] = [];
  const coarse: (Coarse | null)[] = new Array(ROOM_COUNT).fill(null);
  const air = createAirShare();
  const share = air.share;

  function prepare(): void {
    if (occVersion === world.version) return;
    lightOccluders(world, occ);
    sources = shaftSources(world);
    occVersion = world.version;
  }

  const roomAt = (wx: number, wy: number): number => {
    const c = Math.floor(wx / W), r = Math.floor(wy / H);
    if (c < 0 || r < 0 || c >= MAP_COLS || r >= MAP_ROWS) return -1;
    return r * MAP_COLS + c;
  };

  /** Tiles of a den region (the flood fill from `d`, bounded by solids and the bore: R5(f)). */
  function denTiles(def: RoomDef): Uint8Array {
    const seen = new Uint8Array(COLS * ROWS);
    const rest = def.marks.find((m) => m.kind === 'rest');
    if (!rest) return seen;
    const open = (t: number) => t !== TILE_ID.MASONRY && t !== TILE_ID.IRON && t !== TILE_ID.PIPE && t !== TILE_ID.DOOR && t !== TILE_ID.BORE;
    const stack = [rest.ty * COLS + rest.tx];
    seen[stack[0]] = 1;
    while (stack.length) {
      const k = stack.pop()!;
      const tx = k % COLS, ty = (k - tx) / COLS;
      const nb = [tx > 0 ? k - 1 : -1, tx < COLS - 1 ? k + 1 : -1, ty > 0 ? k - COLS : -1, ty < ROWS - 1 ? k + COLS : -1];
      for (const n of nb) if (n >= 0 && !seen[n] && open(def.tiles[n])) { seen[n] = 1; stack.push(n); }
    }
    return seen;
  }

  /** The coarse model of a room, built once per door state from world data alone. */
  function coarseOf(r: number): Coarse | null {
    const def = world.def.rooms[r];
    if (!def) return null;
    prepare();
    const c = coarse[r];
    if (c && c.version === world.version) return c;
    const rox = def.col * W, roy = def.row * H;
    const amb = new Float32Array(COLS * ROWS), grate = new Float32Array(COLS * ROWS);
    const line = ambientLine(def), halls = ambientHalls(def);
    const den = def.biome === 'den' || def.lut === 'den' ? denTiles(def) : null;
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const x = tx * TILE + 2, y = ty * TILE + 2, t = ty * COLS + tx;
      amb[t] = den && den[t] ? 0.55 : ambientAt(def, x, y, line, halls);
      let g = 0;
      for (const s of sources) { const f = shaftAt(s, occ, rox + x, roy + y); if (f > g) g = f; }
      grate[t] = band(g, LIGHT.SHAFT_CUTS, LIGHT.SHAFT_VALS);
    }
    // PF6: pool centres flat (x, y pairs), so poolOf reads them without destructuring
    const poolN = Math.min(3, def.pools.length);
    const pools = new Float64Array(6);
    for (let p = 0; p < poolN; p++) { pools[p * 2] = rox + def.pools[p].tx * TILE + 2.5; pools[p * 2 + 1] = roy + def.pools[p].ty * TILE + 2.5; }
    const out: Coarse = { version: world.version, amb, grate, pools, poolN };
    coarse[r] = out;
    return out;
  }

  const tileOf = (wx: number, wy: number, r: number): number => {
    const def = world.def.rooms[r];
    const tx = Math.floor((wx - def.col * W) / TILE), ty = Math.floor((wy - def.row * H) / TILE);
    return (ty < 0 ? 0 : ty >= ROWS ? ROWS - 1 : ty) * COLS + (tx < 0 ? 0 : tx >= COLS ? COLS - 1 : tx);
  };
  const visible = (r: number): boolean => r === room && bake !== null;
  const pix = (wx: number, wy: number): number => {
    const x = Math.floor(wx - ox), y = Math.floor(wy - oy);
    return (y < 0 ? 0 : y >= H ? H - 1 : y) * W + (x < 0 ? 0 : x >= W ? W - 1 : x);
  };

  function ambientOf(wx: number, wy: number, r: number): number {
    if (r < 0) return 0;
    if (visible(r)) {
      // round 2 (AD3): the drowned row's light.r is coded apart and holds the picture's ambient;
      // the animals keep round 1's sense of it (lightbake simAmbientK)
      const def = world.def.rooms[r];
      const v = bake!.light[pix(wx, wy) * 4];
      return (def.biome === 'drowned' ? (v / DROWNED_CODE) * simAmbientK(def) : v / AMB_CODE) * AMBIENT_K;
    }
    const c = coarseOf(r);
    return c ? c.amb[tileOf(wx, wy, r)] * AMBIENT_K : 0;
  }

  function grateOf(wx: number, wy: number, r: number): number {
    if (r < 0) return 0;
    if (visible(r)) return bake!.light[pix(wx, wy) * 4 + 1] / 255;
    const c = coarseOf(r);
    return c ? c.grate[tileOf(wx, wy, r)] : 0;
  }

  /** Baked or coarse food light, banded by POOL_CUTS (guts not included). */
  function poolOf(wx: number, wy: number, r: number): number {
    if (r < 0) return 0;
    eco.groupGain(r, gains);
    let f = 0;
    if (visible(r)) {
      const b = bake!;
      // R16: a pool dims as its colony drowns
      const x = Math.floor((wx - ox) / 2), y = Math.floor((wy - oy) / 2);
      const t = (y < 0 ? 0 : y >= FOOD_H ? FOOD_H - 1 : y) * FOOD_W + (x < 0 ? 0 : x >= FOOD_W ? FOOD_W - 1 : x);
      let fresh = false;
      for (let g = 0; g < MAX_LIGHT_GROUPS && g < b.groups.length; g++) {
        const v = b.food[g * FOOD_W * FOOD_H + t];
        if (!v) continue;
        // the shares are brought up to date only where a pool reaches the point (PF)
        if (!fresh) { const w = water(); if (w !== null) air.update(b, ox, oy, w.room(r)); fresh = true; }
        f += gains[g] * share[g] * (v / 255);
      }
    } else {
      const c = coarseOf(r);
      if (!c) return 0;
      prepare();
      for (let p = 0; p < c.poolN; p++) {
        const px = c.pools[p * 2], py = c.pools[p * 2 + 1];
        const d2 = ((wx - px) * (wx - px) + (wy - py) * (wy - py)) / (COARSE_REACH * COARSE_REACH);
        if (d2 >= 1 || !lineOfSight(occ, px, py, wx, wy)) continue;
        const q = 1 - d2;
        f += gains[p] * COARSE_PEAK * q * q;
      }
    }
    return band(f, LIGHT.POOL_CUTS, LIGHT.POOL_VALS);
  }

  /** Gut lamps of real grazers on this point, the brightest (GUT_CUTS bands x the lamp's gain). */
  function gutsOf(wx: number, wy: number, except: number): number {
    let best = 0;
    for (let i = 1; i < store.high; i++) {
      if (i === except || !store.alive[i] || !store.real[i]) continue;
      const rr = GUT_R[store.species[i]];
      const gain = store.glow[i];
      if (!rr || gain <= 0) continue;
      const dx = wx - store.x[i], dy = wy - store.y[i];
      const d2 = (dx * dx + dy * dy) / (rr * rr);
      if (d2 >= 1) continue;
      const q = 1 - d2;
      const v = band(q * q, LIGHT.GUT_CUTS, LIGHT.GUT_VALS) * gain;
      if (v <= best) continue;
      prepare();
      if (lineOfSight(occ, store.x[i], store.y[i], wx, wy)) best = v;
    }
    return best;
  }

  /** The player's organ on this point: HERO_CUTS bands of (1 - (d/r)^2)^2, r = 16 + 40 x glow,
   *  zero behind a solid tile. store.glow[0] is the player's glow g. */
  function organOf(wx: number, wy: number): number {
    if (!store.alive[0] || store.high < 1) return 0;
    const g = Math.max(0, Math.min(1, store.glow[0]));
    const r = 16 + 40 * g;
    const dx = wx - store.x[0], dy = wy - store.y[0];
    const d2 = (dx * dx + dy * dy) / (r * r);
    if (d2 >= 1) return 0;
    const q = 1 - d2;
    const v = band(q * q, LIGHT.HERO_CUTS, LIGHT.HERO_VALS);
    if (v <= 0) return 0;
    prepare();
    return lineOfSight(occ, store.x[0], store.y[0], wx, wy) ? v : 0;
  }

  const foodAt = (wx: number, wy: number, except: number): number => {
    // R15: no pool and no gut lamp lands under the line (watched or not: the water is one model)
    const w = water();
    if (w !== null && w.depth(wx, wy) > WET_PX) return 0;
    const r = roomAt(wx, wy);
    return Math.max(poolOf(wx, wy, r), gutsOf(wx, wy, except));
  };

  return {
    // `except`: a creature index whose own lamp is left out (CREATURES.md 0.1 counts the player's
    // emission in its `glow` term; with its organ in `light_at` too, it could never hide at ember).
    at(wx: number, wy: number, except = -1): number {
      const r = roomAt(wx, wy);
      if (r < 0) return 0;
      const amber = except === 0 ? 0 : organOf(wx, wy);
      return ambientOf(wx, wy, r) + grateOf(wx, wy, r) + foodAt(wx, wy, except) + amber;
    },
    food: (wx, wy) => foodAt(wx, wy, -1),
    grate: (wx, wy) => grateOf(wx, wy, roomAt(wx, wy)),
    line(wx, wy) {
      const w = water();
      if (!w) return 0;
      const sy = w.surfaceY(wx, wy);
      if (Number.isNaN(sy)) return 0;
      const r = roomAt(wx, Math.min(MAP_ROWS * H - 1, Math.max(0, sy)));
      if (r < 0) return 0;
      if (visible(r)) {
        const S = w.room(r).S;
        const col = Math.floor((wx - ox) / (W / SURF_COLS));
        const v = S[col < 0 ? 0 : col >= SURF_COLS ? SURF_COLS - 1 : col];
        if (v > 0) return v;
      }
      // eblib.surface_row: 0.2 + shaft 2 rows above x 0.95 + food 4 rows above x 0.9 + organ 3 rows above x 0.7
      const s = 0.2 + 0.95 * (grateOf(wx, sy - 2, roomAt(wx, sy - 2)) > 0 ? 1 : 0) + 0.9 * foodAt(wx, sy - 4, -1) + 0.7 * organOf(wx, sy - 3);
      return s > 1.4 ? 1.4 : s;
    },
    get attached() { return bake ? room : -1; },   // round 2 (PF1)
    attach(r, b) {
      room = r;
      bake = b;
      const def = world.def.rooms[r];
      ox = def ? def.col * W : 0;
      oy = def ? def.row * H : 0;
    },
  };
}

