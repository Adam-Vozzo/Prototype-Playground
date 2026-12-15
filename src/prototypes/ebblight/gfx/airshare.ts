// Round 3 (RULINGS R16, "a pool dims as its colony drowns"; eblib.air_share is the spec): one gain
// per emitter group, the share of the group's emitter pixels still in air. A colony's pool keeps
// its baked shape and its strength follows that share, so the pools dim and go out as the water
// climbs and a colony wholly under water lights nothing above the line. Nothing is baked again.
//
// The emitters of a group are the baked flora of its sites (every E pixel of the mark layer, at
// full biomass) and the beads of its strings as they hang at the bake. "Under" is taken from the
// body's level, not from the rippled line, so a wave never makes a pool flicker. A bleed group
// (light through an exit) has no emitters here and keeps 1.
//
// light/lightfield.ts holds the same rule for the animals' senses (ENGINE.md 1: no imports
// across owners), so what the sim reads is what the screen shows.
import { COLS, H, MARK, MAX_BODIES, MAX_LIGHT_GROUPS, P, TILE, W, type RoomBake, type RoomWater } from '../contracts';
import { hash2 } from '../core/rng';

/** bake/flora.ts stringLength (R2: 20 to 45 px by hash2(anchor wx, anchor wy, 73)), repeated as in light/lightbake.ts. */
const stringLen = (wx: number, wy: number): number => 20 + Math.floor(hash2(wx, wy, 73) * 26);

export interface AirShare {
  /** The share per group, 0..1 (1 for a group without emitters). Valid after update(). */
  readonly share: Float32Array;
  /** Bring `share` up to date for this bake and this water. `stamp` changes when the bake's
   *  emitters may have (a new mark layer); `ox`, `oy` are the room's world px origin. */
  update(bake: RoomBake, stamp: number, ox: number, oy: number, water: RoomWater): void;
}

export function createAirShare(): AirShare {
  const share = new Float32Array(MAX_LIGHT_GROUPS).fill(1);
  // the emitters, group-major: xs, ys and the start of each group's run
  let ex = new Int16Array(1024), ey = new Int16Array(1024);
  const start = new Int32Array(MAX_LIGHT_GROUPS + 1);
  const siteGroup = new Int8Array(256);
  let tableBake: RoomBake | null = null, tableStamp = -1;
  const key = new Int32Array(MAX_BODIES + 2).fill(-0x7fffffff);

  function build(bake: RoomBake, ox: number, oy: number): void {
    siteGroup.fill(-1);
    for (const s of bake.sites) if (s.index + 1 < siteGroup.length && s.group >= 0 && s.group < MAX_LIGHT_GROUPS) siteGroup[s.index + 1] = s.group;
    const m = bake.mark, geom = bake.geom;
    const count = new Int32Array(MAX_LIGHT_GROUPS);
    const beadsOf = (visit: (g: number, x: number, y: number) => void): void => {
      for (const s of bake.sites) {
        if (s.kind !== 'string' || s.group < 0 || s.group >= MAX_LIGHT_GROUPS) continue;
        const ax = s.tx * TILE + 2, ay = s.ty * TILE;
        const len = stringLen(ox + ax, oy + ay);
        for (let d = 4; d <= len; d += 4) {
          const y = Math.min(ay + d, ay + len);
          if (y >= H || geom[(y * W + ax) * 4 + 2] <= 128) break;
          visit(s.group, ax, y);
        }
      }
    };
    const flora = (visit: (g: number, x: number, y: number) => void): void => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const g = siteGroup[m[o + 1]];
        if (g < 0 || (m[o + 3] & MARK.FAR_STEP)) continue;
        const pal = m[o] - 1;
        if (pal >= P.E1 && pal <= P.E4) visit(g, x, y);
      }
    };
    flora((g) => { count[g]++; });
    beadsOf((g) => { count[g]++; });
    let total = 0;
    for (let g = 0; g < MAX_LIGHT_GROUPS; g++) { start[g] = total; total += count[g]; }
    start[MAX_LIGHT_GROUPS] = total;
    if (total > ex.length) { ex = new Int16Array(total * 2); ey = new Int16Array(total * 2); }
    count.fill(0);
    const put = (g: number, x: number, y: number): void => { const k = start[g] + count[g]++; ex[k] = x; ey[k] = y; };
    flora(put);
    beadsOf(put);
  }

  return {
    share,
    update(bake, stamp, ox, oy, water) {
      let fresh = false;
      if (bake !== tableBake || stamp !== tableStamp) { build(bake, ox, oy); tableBake = bake; tableStamp = stamp; fresh = true; }
      // the water as this rule reads it: the bodies' tiles (version) and each level's whole pixel
      const lvl = water.level;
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
          // under: a wet tile whose body's level stands above the pixel (y > floor(level))
          if (b === 0 || b > MAX_BODIES || key[b + 1] === -99 || y <= key[b + 1]) dry++;
        }
        share[g] = dry / n;
      }
    },
  };
}
