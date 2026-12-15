// Bead-strings (ENGINE.md 1 and 7 assignment 8; ART_BIBLE.md 8; RULINGS R2 and R11; eblib.py
// bead_strings and put_flora; ref6_beds.strings_at). Owner: creature kit (assignment 8).
// Cosmetic: the sim never reads them. The first client of the creature kit: each string is a
// verlet rope (kit/chain.ts) pinned at its `!` anchor, kept out of the tiles by the signed
// distance, drawn as a 1 px V3 thread with an E2 bead every 4 px and a hot E3 tip.
//
// - One `!` mark hangs one string (R2), 20 to 45 px long by hash: the rule of bake/flora.ts
//   stringLength(), hash2(anchor wx, anchor wy, 73), so the bake's lip beads and site pixel count
//   agree with what is drawn here.
// - An anchor with a solid above it hangs from the soffit (wy = tile top). In the drowned row an
//   anchor may sit on the bed below it (R2): that string lies along the bed in air, drapes over
//   its edge, and floats up under water (ref6_beds.strings_at).
// - In air a string hangs under gravity with a slow draught (none under reduced motion); under
//   water it floats up and trails just under the surface along the current and its own lie side.
//   So a rising tide gathers each curtain upward from its tip and a falling one lets it hang again
//   (WORLD.md 2.4 item 4: the curtain shows how high the water has been).
// - Its length is shortened by the site's biomass: 0.2 + 0.8 * b of the full length, never under
//   one bead (CREATURES.md 1.3: b drives how many bead pixels show).
// - It is eaten short above a Float: while a Float sits within 9 px of the tip, the tip loses one
//   bead every 3 s (the Float's nibble rate, CREATURES.md 2.1); an eaten string regrows by one bead
//   in 80 s, and comes back to its biomass length when the room is entered again. As the line
//   falls the eaten ends hang higher over each Float (CREATURES.md 5, moment 1).
// - Round 3 (RULINGS R15, R16): an anchor with nothing above it and a machine's box directly below
//   stands on the machine's crown (r12's volute, ref-2) and floats up like a bed string; when the
//   water leaves it, it slumps to two beads on the crown and unfurls again as the tide rises. On
//   entering a room a string over a Float is already eaten short: its tip ends 3 to 8 px clear
//   of the Float (R16 "strings over a Float line are eaten short").
// Node-safe (no DOM): the motion sheet of the r11 curtain is made in Node with this file.
import {
  DT, DYN, MAX_SITES, P, SPECIES, TILE, WHO, W, H, MAP_COLS,
  type DrawEnv, type Fx, type RoomDef,
} from '../contracts';
import { hash2 } from '../core/rng';
import { layRope, push, rope, ropeCollide } from '../kit/chain';

const MAX_STRINGS = MAX_SITES;
const NPTS = 12;                       // rope points at most (techniques.md 2.2 item 8)
const STRING_MIN = 20, STRING_MAX = 45;   // R2, the same rule as bake/flora.ts
const BEAD_PITCH = 4;
const GRAVITY = 420;                   // px/s^2 in air
const BUOY = 300;                      // px/s^2 up under water
const AIR_DRAG = 0.05, WATER_DRAG = 0.2;
const DRAUGHT = 8;                     // px/s^2, slow lateral sway in air
const LIE = 70;                        // px/s^2, a bed-anchored string lying toward its side in air
const TRAIL = 30;                      // px/s^2, sideways under the surface
const UNDER = 1.5;                     // px a floating point stays under the surface
const NIBBLE_S = 3;                    // s per bead nibbled by a Float
const NIBBLE_DX = 9, NIBBLE_DY = 7;    // px: a Float this close to the tip is grazing it
const REGROW = BEAD_PITCH / 80;        // px/s for an eaten string
const SETTLE = 150;                    // ticks of settling on entering a room
const THREAD = DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW;
const BLOOM_E2 = 94, BLOOM_E3 = 170;   // dynamic bloom bytes: EMIT_E2 0.55 and E3 1.0 x 170 (gfx/palette.ts)
const MAX_FLOATS = 64;

/** Full length of the string a `!` anchor at world px (wx, wy) hangs: bake/flora.ts stringLength. */
export function stringLength(wx: number, wy: number): number {
  return STRING_MIN + Math.floor(hash2(wx, wy, 73) * (STRING_MAX - STRING_MIN + 1));
}

export interface StringsFx extends Fx {
  /** Strings of the room now held (debug and tools). */
  readonly count: number;
  /** Tip of string k in world px: out[0], out[1]. */
  tip(k: number, out: Float32Array): void;
  /** Round 3 (PF4): enterRoom with at least `now` of the SETTLE ticks run now, and more until the
   *  ropes are still; the rest wait for settle() (core/game.ts: the quiet frames after a cut in play). */
  enterSpread(env: DrawEnv, now: number): void;
  /** Run up to `steps` of the settling ticks still owed; returns how many are left. */
  settle(env: DrawEnv, steps: number): number;
}

export function createStrings(): StringsFx {
  const pts: Float32Array[] = [];
  for (let k = 0; k < MAX_STRINGS; k++) pts.push(new Float32Array(NPTS * 4));
  const ax = new Float32Array(MAX_STRINGS), ay = new Float32Array(MAX_STRINGS);
  const up = new Uint8Array(MAX_STRINGS);            // 1: anchored on a bed below
  const crownK = new Uint8Array(MAX_STRINGS);        // 1: standing on a machine's crown (round 3)
  const side = new Int8Array(MAX_STRINGS);
  const seed = new Uint8Array(MAX_STRINGS);
  const site = new Int16Array(MAX_STRINGS);
  const npts = new Uint8Array(MAX_STRINGS);
  const full = new Float32Array(MAX_STRINGS), len = new Float32Array(MAX_STRINGS);
  const eaten = new Float32Array(MAX_STRINGS), nib = new Float32Array(MAX_STRINGS);
  const wet = new Uint8Array(NPTS);
  const fxs = new Float32Array(MAX_FLOATS), fys = new Float32Array(MAX_FLOATS);
  const flowOut = new Float32Array(2);
  let count = 0, room = -1, ox = 0, oy = 0;

  let owed = 0;                                       // settling ticks still to run (PF4)
  const enter = (env: DrawEnv, settleNow = SETTLE): void => {
    const sim = env.sim, world = sim.world;
    room = sim.view.room;
    ox = (room % MAP_COLS) * W; oy = Math.floor(room / MAP_COLS) * H;
    count = 0;
    const def: RoomDef | undefined = world.def.rooms[room];
    if (!def) return;
    const sites = sim.eco.sites(room);
    let siteIndex = 0;
    for (const m of def.marks) {
      const grows = m.kind === 'seam' || m.kind === 'rivet' || m.kind === 'string';
      if (!grows) continue;
      const index = siteIndex++;
      if (index >= MAX_SITES || m.kind !== 'string' || count >= MAX_STRINGS) continue;
      const k = count++;
      // the site this string feeds: the ecology's list when it has one, else the bake's order
      let s = index;
      for (const sd of sites) if (sd.kind === 'string' && sd.tx === m.tx && sd.ty === m.ty) { s = sd.index; break; }
      site[k] = s;
      const wtx = (room % MAP_COLS) * (W / TILE) + m.tx, wty = Math.floor(room / MAP_COLS) * (H / TILE) + m.ty;
      const above = world.solid(wtx, wty - 1, WHO.ANIMAL), below = world.solid(wtx, wty + 1, WHO.ANIMAL);
      // round 3 (R15 "a string may rise from a machine's top edge under the line", validator rule
      // 5): an anchor with nothing above and a machine's box directly below stands on its crown
      // (a string under a machine's body inside its box, as r11's curtain, hangs: its own tile is in
      // the box too, so it is no crown string)
      const crown = !above && !below && def.props.some((p) => p.kind === 'machine'
        && m.tx >= p.x && m.tx < p.x + p.w && m.ty + 1 >= p.y && m.ty + 1 < p.y + p.h)
        && !def.props.some((p) => p.kind === 'machine' && m.tx >= p.x && m.tx < p.x + p.w && m.ty >= p.y && m.ty < p.y + p.h);
      up[k] = !above && (below || crown) ? 1 : 0;
      crownK[k] = crown && !below ? 1 : 0;
      const awx = ox + m.tx * TILE + 2, awy = oy + m.ty * TILE;
      full[k] = stringLength(awx, awy);
      ax[k] = awx + 0.5;
      ay[k] = up[k] ? oy + m.ty * TILE + TILE - 1 + 0.5 : awy + 0.5;
      side[k] = hash2(awx, awy, 74) < 0.5 ? -1 : 1;
      seed[k] = Math.floor(hash2(awx, awy, 75) * 4);
      npts[k] = Math.min(NPTS, Math.ceil(full[k] / BEAD_PITCH) + 1);
      eaten[k] = full[k];
      nib[k] = 0;
      // round 3 (AD5, R16 "food reads as eaten"): a string over a Float has been grazed before the
      // room is entered: its tip ends a few px short of the nearest Float under it (by hash, 3 to 8
      // px clear), so a still shows the curtain eaten short over the Float line
      const nf = gatherFloats(env);
      for (let f = 0; f < nf; f++) {
        if (Math.abs(fxs[f] - (awx + 0.5)) >= NIBBLE_DX) continue;
        const reach = up[k] ? ay[k] - fys[f] : fys[f] - ay[k];
        if (reach <= 0 || reach > full[k] + NIBBLE_DY) continue;
        const short = Math.max(BEAD_PITCH, reach - 3 - Math.floor(hash2(awx, awy, 76 + f) * 6));
        if (short < eaten[k]) eaten[k] = short;
      }
      len[k] = targetLen(env, k);
      const p = pts[k];
      p[0] = ax[k]; p[1] = ay[k]; p[2] = ax[k]; p[3] = ay[k];
      layRope(p, npts[k], len[k] / (npts[k] - 1), up[k] ? side[k] : 0, up[k] ? 0 : 1);
    }
    // PF4: a spread settle runs at least `settleNow` ticks, and goes on until every rope is still
    // (no point moving STILL_PX a tick): a curtain still floating up to the line is settled in
    // full on the cut frame, as before, so no rope is drawn out of place; the ticks left once all
    // are still move them by less than that and wait for the quiet frames
    let t = 0;
    for (; t < SETTLE; t++) {
      if (t >= settleNow && still()) break;
      step(env, false);
    }
    owed = SETTLE - t;
  };
  const STILL_PX = 0.002;
  const still = (): boolean => {
    for (let k = 0; k < count; k++) {
      const p = pts[k];
      for (let i = 1, n = npts[k]; i < n; i++) {
        const o = i * 4;
        if (Math.abs(p[o] - p[o + 2]) > STILL_PX || Math.abs(p[o + 1] - p[o + 3]) > STILL_PX) return false;
      }
    }
    return true;
  };

  /** Length the site's biomass allows, never longer than what the Floats have left. */
  const targetLen = (env: DrawEnv, k: number): number => {
    const b = env.sim.eco.biomass[room * MAX_SITES + site[k]];
    const bb = b === b ? (b < 0 ? 0 : b > 1 ? 1 : b) : 1;
    const want = Math.max(BEAD_PITCH, full[k] * (0.2 + 0.8 * bb));
    return Math.min(want, eaten[k]);
  };

  const gatherFloats = (env: DrawEnv): number => {
    const s = env.sim.store;
    let n = 0;
    for (let j = 1; j < s.high && n < MAX_FLOATS; j++) {
      if (!s.alive[j] || !s.real[j] || s.species[j] !== SPECIES.FLOAT) continue;
      const x = s.x[j], y = s.y[j];
      if (x < ox - 16 || x >= ox + W + 16 || y < oy - 16 || y >= oy + H + 16) continue;
      fxs[n] = x; fys[n] = y; n++;
    }
    return n;
  };

  const step = (env: DrawEnv, graze: boolean): void => {
    const sim = env.sim, world = sim.world, water = sim.water;
    const tick = sim.tick, calm = env.reducedMotion;
    const nf = graze ? gatherFloats(env) : 0;
    for (let k = 0; k < count; k++) {
      const p = pts[k], n = npts[k];
      // length: biomass, then the Floats
      if (graze) {
        const tx = p[(n - 1) * 4], ty = p[(n - 1) * 4 + 1];
        let grazed = false;
        for (let f = 0; f < nf; f++) {
          if (Math.abs(fxs[f] - tx) < NIBBLE_DX && Math.abs(fys[f] - ty) < NIBBLE_DY) { grazed = true; break; }
        }
        if (grazed) {
          nib[k] += DT;
          if (nib[k] >= NIBBLE_S) { nib[k] = 0; eaten[k] = Math.max(BEAD_PITCH, Math.min(eaten[k], len[k]) - BEAD_PITCH); }
        } else {
          nib[k] = Math.max(0, nib[k] - DT);
          eaten[k] = Math.min(full[k], eaten[k] + REGROW * DT);
        }
      }
      // round 3: a string on a machine's crown slumps when the water leaves it, two beads lying on
      // the crown (iron is not a solid the rope can rest on), and unfurls again as the tide rises
      let want = targetLen(env, k);
      if (crownK[k] && water.depth(ax[k], ay[k] - 1) <= 0) want = Math.min(want, 2 * BEAD_PITCH);
      len[k] = want < len[k] ? want : len[k] + (want - len[k]) * 0.05;
      const seg = len[k] / (n - 1);
      // forces
      for (let i = 1; i < n; i++) {
        const o = i * 4, x = p[o], y = p[o + 1];
        const d = water.depth(x, y);
        if (d > 0) {
          wet[i] = 1;
          water.flow(x, y, flowOut);
          const fx = (flowOut[0] * WATER_DRAG) / DT, fy = (flowOut[1] * WATER_DRAG) / DT;
          push(p, i, side[k] * TRAIL + fx, -BUOY + fy, WATER_DRAG);
        } else {
          wet[i] = 0;
          const lat = up[k] ? side[k] * LIE : calm ? 0 : DRAUGHT * Math.sin(tick * 0.031 + seed[k] * 1.7 + k * 2.3 + i * 0.35);
          push(p, i, lat, GRAVITY, AIR_DRAG);
        }
      }
      p[0] = ax[k]; p[1] = ay[k]; p[2] = ax[k]; p[3] = ay[k];
      rope(p, n, seg, 0, 0, 0, 4);
      // a floating point stays just under the surface: it trails there instead of breaking it
      for (let i = 1; i < n; i++) {
        if (!wet[i]) continue;
        const o = i * 4, s = water.surfaceY(p[o], p[o + 1]);
        if (s === s && p[o + 1] < s + UNDER) { p[o + 1] = s + UNDER; p[o + 3] = p[o + 1]; }
      }
      ropeCollide(p, n, world, WHO.ANIMAL, 0.5, 0.3);
      if (crownK[k]) for (let i = 1; i < n; i++) if (!wet[i] && p[i * 4 + 1] > ay[k] + 1) { p[i * 4 + 1] = ay[k] + 1; p[i * 4 + 3] = p[i * 4 + 1]; }
      p[0] = ax[k]; p[1] = ay[k];
    }
  };

  const fx: StringsFx = {
    get count() { return count; },
    tip(k, out) {
      const p = pts[k], n = npts[k];
      out[0] = p[(n - 1) * 4]; out[1] = p[(n - 1) * 4 + 1];
    },
    enterRoom(env) { enter(env); },
    enterSpread(env, now) { enter(env, now); },
    settle(env, steps) {
      if (env.sim.view.room !== room) return owed;
      const n = steps < owed ? steps : owed;
      for (let t = 0; t < n; t++) step(env, false);
      owed -= n;
      return owed;
    },
    animate(env) {
      if (env.sim.view.room !== room) enter(env);
      step(env, true);
    },
    draw(env) {
      if (env.sim.view.room !== room) return;
      const layer = env.layer;
      for (let k = 0; k < count; k++) {
        const p = pts[k], n = npts[k];
        // the thread
        for (let i = 1; i < n; i++) {
          const a = (i - 1) * 4, b = i * 4;
          // PF6: whole px at the call (the layer floors them anyway), so no float is boxed
          layer.line(Math.floor(p[a]), Math.floor(p[a + 1]), Math.floor(p[b]), Math.floor(p[b + 1]), P.V3, THREAD);
        }
        // a bead every 4 px along it (the phase by hash, never on the anchor or beside the tip)
        let next = 2 + seed[k], s = 0;
        for (let i = 1; i < n; i++) {
          const a = (i - 1) * 4, b = i * 4;
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
          const l = Math.sqrt(dx * dx + dy * dy);
          while (next <= s + l && next < len[k] - 2) {
            const u = l > 1e-6 ? (next - s) / l : 0;
            layer.glow(Math.floor(p[a] + dx * u), Math.floor(p[a + 1] + dy * u), P.E2, BLOOM_E2);
            next += BEAD_PITCH;
          }
          s += l;
        }
        // the hot tip
        layer.glow(Math.floor(p[(n - 1) * 4]), Math.floor(p[(n - 1) * 4 + 1]), P.E3, BLOOM_E3);
      }
    },
  };
  return fx;
}
