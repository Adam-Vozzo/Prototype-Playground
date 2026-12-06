// Drips, motes, splash droplets and the spill sheet (ENGINE.md 4.3 item 9; art bible 5, 6, 9;
// WORLD.md 2.3 and 2.4). Owner: water (assignment 7). Cosmetic only: the cosmetic stream and
// hashes, never written into anything the sim reads (ENGINE.md 5.1 rule 3). The water module
// (same owner) records splashes and spills in `water.fx` for this file to read.
//
// The look, from the ref painters: drips are 1 x 2 px S5 (ref1_gallery, ref2_cistern); motes are
// single S3 pixels inside grate light only (DYN.GATE_LIT; art bible 5: "drawn only inside grate or
// amber light"), rising in the flood and settling in the ebb (WORLD.md 2.4 item 6), frozen under
// reduced motion (art bible 9); droplets are 1 px, T1 over a lit line and W5 over a dark one;
// the spill sheet is W4 with T1 dashes falling through it, with rings where it lands.
import {
  DT, DYN, H, LINE_ABOVE, LINE_NONE, MAX_PARTICLES, P, TILE, TILE_ID, W,
  type DrawEnv, type Fx, type Pal, type RoomDef, type Rng,
} from '../contracts';
import { hash2 } from '../core/rng';
import type { WaterFx, WaterWithFx } from '../water/surface';

const KIND = { NONE: 0, DRIP: 1, DROPLET: 2, MOTE: 3 } as const;
const GRAVITY = 300;                         // px/s^2
const DRIP = { HANG_S: 0.45, BASE_PER_S: 0.5, EBB_PER_S: 2.0, LEAK_EVERY_S: 1.3, MAX: 24 } as const;
const MOTE = { MAX: 40, RISE: 2.0, SETTLE: 1.0, JITTER: 0.6 } as const;
const DROPLETS = { MIN: 3, MAX: 10 } as const;
const SHEET = { SPEED: 60, RING_EVERY: 12 } as const;
const FLAGS = DYN.INK | DYN.NO_SHADOW;
const SRC_MAX = 512;

export function createParticles(): Fx {
  const px = new Float32Array(MAX_PARTICLES), py = new Float32Array(MAX_PARTICLES);
  const vx = new Float32Array(MAX_PARTICLES), vy = new Float32Array(MAX_PARTICLES);
  const kind = new Uint8Array(MAX_PARTICLES), age = new Float32Array(MAX_PARTICLES);
  const col = new Uint8Array(MAX_PARTICLES);
  // drip sources (world px) and mote boxes of the visible room
  const srcX = new Int32Array(SRC_MAX), srcY = new Int32Array(SRC_MAX);
  let srcCount = 0;
  const leakX: number[] = [], leakY: number[] = [], leakT: number[] = [];
  const moteBox: { x0: number; x1: number; y0: number; y1: number; lean: number }[] = [];
  let room = -1, ox = 0, oy = 0;
  let seenSplash = 0, sheetTick = 0;
  // Round 2 polish (A2): the ebb current down a stairwell (the r31 / r32 spill, world/movers.ts).
  // Each landing's lip (world px): water runs along the landing to its open end, falls off it and
  // piles on the landing below. lipX/lipY: the lip pixel on the landing's top; lipDir: which way the
  // water runs along the landing (+1 east); lipEnd: where the fall lands; lipFrom: the landing's far end.
  const lipX: number[] = [], lipY: number[] = [], lipDir: number[] = [], lipEnd: number[] = [], lipFrom: number[] = [];
  let spillMover: { vy: number } | null = null;
  let drips = 0, motes = 0;

  const free = (): number => {
    for (let i = 0; i < MAX_PARTICLES; i++) if (kind[i] === KIND.NONE) return i;
    return -1;
  };
  const kill = (i: number) => {
    if (kind[i] === KIND.DRIP) drips--;
    else if (kind[i] === KIND.MOTE) motes--;
    kind[i] = KIND.NONE;
  };

  /** The ebb current (round 2 polish, A2: water running down a shaft, not rain). While the spill
   *  runs, dashes run along each landing to its lip, fall off the lip as a thin sheet and pile on
   *  the landing below in a small heap of broken water. Only in water (the spill column is under
   *  the line), only on the stair: nothing in the open column away from the lips. W ramp only. */
  const drawEbb = (env: DrawEnv): void => {
    const m = spillMover;
    if (!m || !lipX.length) return;
    const v = m.vy;
    if (!(v > 3)) return;
    const L = env.layer, water = env.sim.water;
    const t = env.reducedMotion ? 0 : env.sim.tick * DT;
    const f = DYN.INK | DYN.KEEP_WET | DYN.NO_SHADOW;
    const wet = (x: number, y: number) => water.depth(x + 0.5, y + 0.5) > 3;   // clear of the line (rubric 2)
    const k = Math.min(1, v / 40);                         // how hard it runs: 0..1
    for (let i = 0; i < lipX.length; i++) {
      const lx = lipX[i], ly = lipY[i], dir = lipDir[i];
      // along the landing's top, toward the lip: dashes of W4 with a W5 head (1 px over the ledge)
      const run = Math.abs(lx - lipFrom[i]);
      for (let d = 0; d <= run; d++) {
        const x = lx - dir * d, y = ly - 1;
        if (!wet(x, y)) continue;
        const ph = (d + t * v * 0.6) / 5;
        const u = ph - Math.floor(ph);
        if (u < 0.45 * k) L.put(x, y, u < 0.12 ? P.W5 : P.W4, f);
      }
      // off the lip: a 1-2 px sheet hugging the lip's face, dashes falling at the current's speed
      const y1 = lipEnd[i];
      for (let y = ly; y < y1; y++) {
        if (!wet(lx, y)) continue;
        const ph = (y - t * v) / 6;
        const u = ph - Math.floor(ph);
        L.put(lx, y, u < 0.2 ? P.W5 : P.W4, f);
        if (k > 0.5 && u < 0.5) L.put(lx + dir, y, P.W3, f);
      }
      // the pile on the landing below: broken water 2 px high, 3 to 5 px wide, churning
      const py = y1 - 1;
      if (!wet(lx, py)) continue;
      const w = 2 + Math.round(2 * k);
      for (let dx = -w; dx <= w; dx++) {
        const x = lx + dx;
        const hgt = dx === 0 ? 2 : Math.abs(dx) <= 1 ? 2 : 1;
        for (let dy = 0; dy < hgt; dy++) {
          if (!wet(x, py - dy)) continue;
          const c = hash2(x, Math.floor(t * 10) + dy * 7, 0x6b);
          if (c < 0.25 + 0.5 * k) L.put(x, py - dy, c < 0.2 ? P.W5 : P.W4, f);
        }
      }
    }
  };

  const fxOf = (env: DrawEnv): WaterFx | null => (env.sim.water as Partial<WaterWithFx>).fx ?? null;
  /** The line row (room px) at room column x, or null. */
  const lineAt = (env: DrawEnv, x: number): number | null => {
    if (x < 0 || x >= W) return null;
    const ly = env.sim.water.room(room).lineY[x | 0];
    if (ly === LINE_NONE) return null;
    return ly === LINE_ABOVE ? -1 : ly;
  };
  const solidAt = (env: DrawEnv, wx: number, wy: number): boolean => {
    const t = env.sim.world.tile(Math.floor(wx / TILE), Math.floor(wy / TILE));
    return t === TILE_ID.MASONRY || t === TILE_ID.IRON || t === TILE_ID.DOOR || t === TILE_ID.PIPE;
  };

  /** The landings of the spill column in this room (round 2 polish, A2). A landing is a run of
   *  grate or masonry tiles across the column; its lip is the end with open water beyond it. */
  function scanSpill(env: DrawEnv): void {
    lipX.length = 0; lipY.length = 0; lipDir.length = 0; lipEnd.length = 0; lipFrom.length = 0;
    spillMover = null;
    const world = env.sim.world;
    let box: { x: number; y: number; w: number; h: number; vy: number } | null = null;
    for (const m of world.movers) {
      if (m.room !== room || m.solid || !m.id.startsWith('spill') || m.id.endsWith('-draw')) continue;
      box = m; break;
    }
    if (!box) return;
    spillMover = box;
    const tx0 = Math.floor(box.x / TILE), tx1 = Math.floor((box.x + box.w - 1) / TILE);
    const ty0 = Math.floor(box.y / TILE), ty1 = Math.floor((box.y + box.h - 1) / TILE);
    const t = (tx: number, ty: number) => world.tile(tx, ty);
    const ledge = (tx: number, ty: number) => t(tx, ty) === TILE_ID.GRATE;
    const stops = (tx: number, ty: number) => { const k = t(tx, ty); return k !== TILE_ID.AIR && k !== TILE_ID.RUNG && k !== TILE_ID.CHAIN; };
    for (let ty = ty0; ty <= ty1; ty++) {
      let tx = tx0;
      while (tx <= tx1) {
        if (!ledge(tx, ty)) { tx++; continue; }
        let e = tx;
        while (e + 1 <= tx1 && ledge(e + 1, ty)) e++;
        // the open end: the side whose next tile is not a ledge or a wall
        const eastOpen = e + 1 <= tx1 && !stops(e + 1, ty), westOpen = tx - 1 >= tx0 && !stops(tx - 1, ty);
        if (eastOpen !== westOpen) {
          const dir = eastOpen ? 1 : -1;
          const lx = eastOpen ? (e + 1) * TILE : tx * TILE - 1;
          let fy = ty + 1;
          while (fy <= ty1 + 1 && !stops(Math.floor(lx / TILE), fy)) fy++;
          lipX.push(lx); lipY.push(ty * TILE); lipDir.push(dir); lipEnd.push(fy * TILE); lipFrom.push(eastOpen ? tx * TILE : (e + 1) * TILE - 1);
        }
        tx = e + 1;
      }
    }
  }

  function scanRoom(env: DrawEnv, def: RoomDef): void {
    srcCount = 0; leakX.length = 0; leakY.length = 0; leakT.length = 0; moteBox.length = 0;
    const g = env.sim.world;
    const tx0 = def.col * 64, ty0 = def.row * 36;
    // ceilings that the tide wets: the undersides of solids at or below the high line (the crust)
    const wetTop = def.tideHigh === null ? 99 : def.tideHigh === 'above' ? 0 : def.tideHigh;
    for (let y = Math.max(1, wetTop); y < 36 && srcCount < SRC_MAX; y++) {
      for (let x = 0; x < 64 && srcCount < SRC_MAX; x++) {
        const t = g.tile(tx0 + x, ty0 + y - 1), b = g.tile(tx0 + x, ty0 + y);
        const solidT = t === TILE_ID.MASONRY || t === TILE_ID.IRON;
        const openB = b === TILE_ID.AIR || b === TILE_ID.RUNG || b === TILE_ID.CHAIN || b === TILE_ID.GRATE;
        if (!solidT || !openB) continue;
        // one source pixel per underside tile, at a hashed column
        const hx = Math.floor(hash2(tx0 + x, ty0 + y, 0x51) * TILE);
        srcX[srcCount] = (tx0 + x) * TILE + hx; srcY[srcCount] = (ty0 + y) * TILE; srcCount++;
      }
    }
    for (const p of def.props) {
      const leak = p.args.leak;
      if (leak) {
        const m = /^(\d+),(\d+)$/.exec(leak);
        if (m) { leakX.push((tx0 + Number(m[1])) * TILE + 2); leakY.push((ty0 + Number(m[2])) * TILE + TILE); leakT.push(0); }
      }
      if (p.kind === 'grille' || p.kind === 'slit') {
        const lean = Number(p.args.lean ?? 0) || 0;
        moteBox.push({ x0: (tx0 + p.x) * TILE, x1: (tx0 + p.x + p.w) * TILE, y0: (ty0 + p.y + p.h) * TILE, y1: (ty0 + 36) * TILE, lean });
      }
    }
  }

  function spawnMote(rng: Rng, env: DrawEnv): void {
    if (!moteBox.length || motes >= MOTE.MAX) return;
    const b = moteBox[rng.int(moteBox.length)];
    const y = rng.range(b.y0, b.y1);
    const x = rng.range(b.x0, b.x1) + b.lean * (y - b.y0);
    const lx = x - ox, ly = y - oy;
    if (lx < 0 || lx >= W || ly < 0 || ly >= H || solidAt(env, x, y)) return;
    const line = lineAt(env, lx);
    if (line !== null && ly >= line - 2) return;
    const i = free();
    if (i < 0) return;
    kind[i] = KIND.MOTE; px[i] = x; py[i] = y; vx[i] = 0; vy[i] = 0; age[i] = rng.range(0, 20); motes++;
  }

  function spawnDrip(x: number, y: number): void {
    if (drips >= DRIP.MAX) return;
    const i = free();
    if (i < 0) return;
    kind[i] = KIND.DRIP; px[i] = x; py[i] = y; vx[i] = 0; vy[i] = 0; age[i] = 0; drips++;
  }

  function spawnDroplets(rng: Rng, env: DrawEnv, wx: number, wy: number, svy: number, width: number): void {
    const lx = wx - ox;
    const line = lineAt(env, lx);
    const y0 = (line !== null && line >= 0 ? line : wy - oy) + oy - 1;
    const n = Math.min(DROPLETS.MAX, DROPLETS.MIN + Math.floor(Math.abs(svy) / 25));
    const lit = env.sim.water.room(room).S[Math.max(0, Math.min(159, Math.floor(lx / 2)))] > 0.4;
    for (let k = 0; k < n; k++) {
      const i = free();
      if (i < 0) return;
      kind[i] = KIND.DROPLET;
      px[i] = wx + rng.range(-width / 2, width / 2); py[i] = y0;
      vx[i] = rng.range(-45, 45);
      vy[i] = -rng.range(40, 60 + Math.min(60, Math.abs(svy) * 0.4));
      age[i] = 0;
      col[i] = lit && rng.chance(0.6) ? P.T1 : P.W5;
    }
  }

  return {
    get live() {                                 // Stats.counts.particles: particles alive now
      let n = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) if (kind[i] !== KIND.NONE) n++;
      return n;
    },
    enterRoom(env) {
      for (let i = 0; i < MAX_PARTICLES; i++) kind[i] = KIND.NONE;
      drips = 0; motes = 0;
      room = env.sim.view.room; ox = env.sim.view.ox; oy = env.sim.view.oy;
      const def = env.sim.world.def.rooms[room];
      if (def) scanRoom(env, def);
      scanSpill(env);
      const fx = fxOf(env);
      seenSplash = fx ? fx.splashCount : 0;
      const rng = env.sim.rng.cosmetic;
      for (let k = 0; k < MOTE.MAX; k++) spawnMote(rng, env);
    },

    animate(env) {
      if (env.sim.view.room !== room) this.enterRoom(env);
      const rng = env.sim.rng.cosmetic;
      const tide = env.sim.clock.tide;
      const water = env.sim.water;

      // splashes recorded by the water since the last tick
      const fx = fxOf(env);
      if (fx) {
        if (fx.splashCount - seenSplash > 16) seenSplash = fx.splashCount - 16;
        while (seenSplash < fx.splashCount) {
          const o = (seenSplash % 16) * 4;
          const wx = fx.splashes[o], wy = fx.splashes[o + 1];
          if (wx >= ox && wx < ox + W && wy >= oy - 12 && wy < oy + H + 12) spawnDroplets(rng, env, wx, wy, fx.splashes[o + 2], fx.splashes[o + 3]);
          seenSplash++;
        }
        // rings where the spill sheet lands
        if (++sheetTick >= SHEET.RING_EVERY) {
          sheetTick = 0;
          for (let s = 0; s < fx.spillCount; s++) {
            const o = s * 4;
            const wx = fx.spills[o], y1 = fx.spills[o + 2];
            if (wx >= ox && wx < ox + W) water.ringAt(wx, y1);
          }
        }
      }

      // drips: off the tide-wet ceilings (more in the ebb), and from every leak
      if (srcCount) {
        const perS = DRIP.BASE_PER_S + (tide.phase === 3 ? DRIP.EBB_PER_S : 0);
        if (rng.chance(perS * DT)) {
          const k = rng.int(srcCount);
          const lx = srcX[k] - ox, line = lineAt(env, lx);
          if (line === null || srcY[k] - oy < line - 3) spawnDrip(srcX[k], srcY[k]);
        }
      }
      for (let k = 0; k < leakX.length; k++) {
        leakT[k] += DT;
        if (leakT[k] >= DRIP.LEAK_EVERY_S) { leakT[k] = rng.range(-0.3, 0.3); spawnDrip(leakX[k], leakY[k]); }
      }

      // motes: keep the shafts populated
      if (motes < MOTE.MAX && rng.chance(0.2)) spawnMote(rng, env);

      const moteDrift = tide.rate > 0 ? -MOTE.RISE : tide.rate < 0 ? MOTE.SETTLE : 0;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const k = kind[i];
        if (k === KIND.NONE) continue;
        age[i] += DT;
        if (k === KIND.MOTE) {
          if (env.reducedMotion) continue;
          vx[i] += rng.range(-1, 1) * MOTE.JITTER * DT * 6;
          vx[i] *= 0.96;
          vy[i] += (moteDrift - vy[i]) * 0.02 + rng.range(-1, 1) * MOTE.JITTER * DT * 4;
          px[i] += vx[i] * DT; py[i] += vy[i] * DT;
          const lx = px[i] - ox, ly = py[i] - oy;
          const line = lineAt(env, lx);
          if (lx < 0 || lx >= W || ly < 0 || ly >= H || solidAt(env, px[i], py[i]) || (line !== null && ly >= line - 2) || age[i] > 60) kill(i);
          continue;
        }
        if (k === KIND.DRIP && age[i] < DRIP.HANG_S) continue;      // a bead forming on the lip
        vy[i] += GRAVITY * DT;
        px[i] += vx[i] * DT; py[i] += vy[i] * DT;
        const lx = px[i] - ox, ly = py[i] - oy;
        if (lx < 0 || lx >= W || ly >= H || ly < -20) { kill(i); continue; }
        const line = lineAt(env, lx);
        if (line !== null && ly >= line && vy[i] > 0) {
          if (k === KIND.DRIP) water.ringAt(px[i], py[i]);
          kill(i);
          continue;
        }
        if (vy[i] > 0 && solidAt(env, px[i], py[i] + 1)) kill(i);
      }
    },

    draw(env) {
      if (env.sim.view.room !== room) return;
      const L = env.layer;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const k = kind[i];
        if (k === KIND.NONE) continue;
        const x = Math.floor(px[i]), y = Math.floor(py[i]);
        if (k === KIND.MOTE) L.put(x, y, P.S3, DYN.GATE_LIT | DYN.NO_SHADOW);
        else if (k === KIND.DRIP) {
          L.put(x, y, P.S5, FLAGS);
          if (age[i] >= DRIP.HANG_S) L.put(x, y - 1, P.S5, FLAGS);
        } else L.put(x, y, col[i] as Pal, FLAGS);
      }
      drawEbb(env);
      // the spill sheet: W4, with T1 dashes falling through it at SHEET.SPEED
      const fx = fxOf(env);
      if (!fx) return;
      const t = env.sim.tick * DT;
      for (let s = 0; s < fx.spillCount; s++) {
        const o = s * 4;
        const wx = fx.spills[o], y0 = fx.spills[o + 1], y1 = fx.spills[o + 2], w = Math.max(1, Math.round(fx.spills[o + 3]));
        if (wx + w < ox || wx - w > ox + W) continue;
        const x0 = Math.round(wx - (w - 1) / 2);
        for (let y = Math.floor(y0); y < Math.floor(y1); y++) {
          for (let x = x0; x < x0 + w; x++) {
            const phase = Math.floor((y - t * SHEET.SPEED) / 3);
            const hot = hash2(x, phase, 0x5e) > 0.72;
            L.put(x, y, hot ? P.T1 : P.W4, FLAGS);
          }
        }
      }
    },
  };
}
