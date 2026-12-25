/**
 * The building around the path. Every cell you can't walk on gets a height: walls beside a room, a shaft beside a
 * walkway, roofs below, towers further off. Nothing may ever stand between the camera and a floor, so each height is
 * capped by the line of sight to the nearest walkable cell behind it.
 */
import { OUT, type Plan, type Room } from './plan';

export const STOREY = 2.8;
/** How steeply the camera looks down, with a margin for the far edge of the screen. */
const SIGHT = 0.95;

export interface Field {
  /** Height of the roof on cells outside the path; NaN where nothing is built. */
  top: Float32Array;
  /** The tallest anything could be here. */
  cap: Float32Array;
  /** Steps to the nearest cell of the path, and that path cell's floor height and index. */
  dist: Uint8Array;
  ref: Float32Array;
  src: Int32Array;
  /** 1 roof garden in front of the next terrace, 2 wall beside a room, 3 shaft, 4 further off, 5 left open. */
  zone: Uint8Array;
}
export const hash = (a: number, b: number, c = 0): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** What the neighbourhood is like: heights in storeys by distance from the path. */
export interface Skyline {
  /** Depths of the shaft next to a railing, then what's across it, then further off. */
  near: readonly number[];
  mid: readonly number[];
  far: readonly number[];
  margin: number;
}

export function buildField(p: Plan, sky: Skyline): Field {
  const g = p.grid;
  const n = g.w * g.h;
  const f: Field = { top: new Float32Array(n).fill(NaN), cap: new Float32Array(n).fill(1e6), dist: new Uint8Array(n).fill(255), ref: new Float32Array(n), src: new Int32Array(n).fill(-1), zone: new Uint8Array(n) };
  const queue = new Int32Array(n);
  let tail = 0;
  for (let i = 0; i < n; i++)
    if (p.kind[i] !== OUT) {
      f.dist[i] = 0;
      f.ref[i] = (p.nw[i] + p.se[i]) / 2;
      f.src[i] = i;
      queue[tail++] = i;
    }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    const x = i % g.w;
    const z = (i / g.w) | 0;
    if (f.dist[i] >= sky.margin) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx;
      const b = z + dz;
      if (a < 0 || b < 0 || a >= g.w || b >= g.h) continue;
      const j = b * g.w + a;
      if (f.dist[j] !== 255) continue;
      f.dist[j] = f.dist[i] + 1;
      f.ref[j] = f.ref[i];
      f.src[j] = f.src[i];
      queue[tail++] = j;
    }
  }
  // line of sight, scanning from the far side towards the camera
  const row = new Float32Array(g.w).fill(1e6);
  const wide = new Float32Array(g.w);
  for (let z = 0; z < g.h; z++) {
    for (let x = 0; x < g.w; x++) {
      const i = z * g.w + x;
      wide[x] = row[x] + SIGHT;
      f.cap[i] = wide[x];
    }
    for (let x = 0; x < g.w; x++) {
      const i = z * g.w + x;
      row[x] = p.kind[i] === OUT ? wide[x] : Math.min(wide[x], Math.min(p.nw[i], p.sw[i]) + 0.3);
    }
  }

  const strip = new Uint8Array(n);
  const box = (x0: number, z0: number, x1: number, z1: number, y: number, zone: number) => {
    for (let z = z0; z < z1; z++)
      for (let x = x0; x < x1; x++) {
        const i = g.index(x + 0.5, z + 0.5);
        if (i < 0 || p.kind[i] !== OUT) continue;
        if (y > f.cap[i]) continue;
        f.top[i] = y;
        f.zone[i] = zone;
        strip[i] = 1;
      }
  };
  for (const l of p.links) {
    if (l.axis !== 'z') continue;
    const q = l.from;
    if (l.kind === 'stairs' && l.yb - l.ya >= 2) {
      box(q.x0 - 1, l.z0, q.x0 + q.w + 1, l.z1, l.yb - 0.32, 1);
      // a storey or two more on part of it, set back from the terrace behind so it hides nothing
      const depth = l.z1 - l.z0 - 3;
      for (const [a, b] of [[q.x0 - 1, l.x0 - 1], [l.x1 + 1, q.x0 + q.w + 1]]) {
        const wide = b - a;
        if (wide < 3 || depth < 2 || p.r.chance(0.25)) continue;
        const cut = wide > 7 ? p.r.int(3, 4) : 0;
        const left = p.r.chance(0.5);
        box(left ? a : a + cut, l.z1 - depth, left ? b - cut : b, l.z1, l.yb + STOREY - 0.3, 1);
      }
    } else if (q.tpl.north !== 'rail' && l.kind === 'door') {
      const y = p.roomY(q, q.d);
      box(q.x0 - 1, l.z0, q.x0 + q.w + 1, l.z1, y + STOREY, 1);
    }
  }
  const side = (i: number, x: number, z: number): 'n' | 's' | 'e' | 'w' => {
    const s = f.src[i];
    const dx = x - (s % g.w);
    const dz = z - ((s / g.w) | 0);
    return Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'e' : 'w') : dz < 0 ? 'n' : 's';
  };
  for (let z = 0; z < g.h; z++)
    for (let x = 0; x < g.w; x++) {
      const i = z * g.w + x;
      const d = f.dist[i];
      if (p.kind[i] !== OUT || strip[i] || d === 255) continue;
      const wx = x + g.ox;
      const wz = z + g.oz;
      const mx = Math.floor(wx / 3);
      const mz = Math.floor(wz / 3);
      const h = hash(mx, mz, p.seed);
      const y = f.ref[i];
      const s = side(i, x, z);
      const own = p.own[f.src[i]];
      const room: Room | undefined = own > 0 && own < 200 ? p.rooms[own - 1] : undefined;
      const link = own >= 200 ? p.links[own - 200] : undefined;
      let wall = false;
      if (room) wall = s === 'e' ? room.east === 'wall' : s === 'w' ? room.west === 'wall' : s === 'n' ? (room.tpl.north ?? 'wall') === 'wall' : false;
      else if (link) wall = link.kind !== 'bridge' && s !== 's';
      let top: number;
      if (wall && d <= 2 + Math.floor(hash(mx, mz, 7) * 2.4)) {
        top = y + STOREY + (d >= 3 && h > 0.5 ? STOREY : 0);
        f.zone[i] = 2;
      } else if (d <= (wall ? 7 : 3)) {
        top = y - STOREY * sky.near[Math.floor(hash(mx, mz, 5) * sky.near.length)];
        f.zone[i] = 3;
      } else {
        const list = d <= 8 ? sky.mid : sky.far;
        top = y + STOREY * list[Math.floor(h * list.length)];
        f.zone[i] = 4;
      }
      while (top > f.cap[i]) top -= STOREY;
      // a step you could mistake for floor
      if (Math.abs(top - y) < 0.9 && d < 3) top = y - 1.2;
      f.top[i] = top;
    }
  // stray single cells look like mistakes: take the neighbours' height
  for (let z = 1; z < g.h - 1; z++)
    for (let x = 1; x < g.w - 1; x++) {
      const i = z * g.w + x;
      if (Number.isNaN(f.top[i])) continue;
      const a = f.top[i - 1];
      const b = f.top[i + 1];
      if (a === b && a !== f.top[i] && a <= f.cap[i] && p.kind[i - 1] === OUT && p.kind[i + 1] === OUT) f.top[i] = a;
    }
  for (const h of p.holes)
    for (let z = h.z0; z < h.z1; z++)
      for (let x = h.x0; x < h.x1; x++) {
        const i = g.index(x + 0.5, z + 0.5);
        if (i < 0 || p.kind[i] !== OUT) continue;
        f.top[i] = h.y;
        f.zone[i] = h.open ? 5 : 4;
      }
  return f;
}
