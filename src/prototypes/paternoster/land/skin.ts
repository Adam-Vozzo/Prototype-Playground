/** Turns a plan into geometry: floors with worn paths and soft corners, steps, walls, railings and the city below. */
import { makeRng, type Rng } from '../core/rng';
import type { V3 } from '../look/mesh';
import { Bake, c3, mix3, quad, scale3, type C3, type Paint } from './bake';
import { hash, STOREY, type Field } from './field';
import type { Kit } from './kits';
import { APRICOT, OUT, TAKEN, type Plan, type Room } from './plan';
import { part, PARTS } from './parts';

const W: C3 = [1, 1, 1];

/**
 * A vertical surface you can draw on without caring which way it faces: `a` runs to the right as you look at it,
 * `y` up and `o` out of the wall towards you.
 */
export class Face {
  constructor(
    readonly b: Bake,
    readonly dir: 's' | 'e' | 'w',
    readonly plane: number,
    readonly peek = false,
  ) {}
  at(a: number, y: number, o: number): V3 {
    return this.dir === 's' ? [a, y, this.plane + o] : this.dir === 'w' ? [this.plane - o, y, a] : [this.plane + o, y, -a];
  }
  private shape(a: number) {
    const p = this.at(a, 0, 0.02);
    return this.b.at(p[0], p[2], this.peek);
  }
  quad(a0: number, a1: number, y0: number, y1: number, o: number, p: Paint): void {
    const r = p.uv ?? 0.5;
    const t = p.top ?? p.c;
    quad(this.shape((a0 + a1) / 2), this.at(a0, y0, o), this.at(a1, y0, o), this.at(a1, y1, o), this.at(a0, y1, o), r === 0 ? [0, 0, 1, 1] : [a0 * r, y0 * r, a1 * r, y1 * r], p.tile, [p.c, p.c, t, t], p.glow, p.sway);
  }
  /** Sits on the wall from o0 to o1. */
  box(a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, p: Paint, lid?: C3): void {
    const r = p.uv ?? 0.5;
    const t = p.top ?? p.c;
    const s = this.shape((a0 + a1) / 2);
    const side = scale3(p.c, 0.8);
    this.quad(a0, a1, y0, y1, o1, p);
    quad(s, this.at(a0, y0, o0), this.at(a0, y0, o1), this.at(a0, y1, o1), this.at(a0, y1, o0), [0, y0 * r, (o1 - o0) * r, y1 * r], p.tile, [side, side, t, t], p.glow);
    quad(s, this.at(a1, y0, o1), this.at(a1, y0, o0), this.at(a1, y1, o0), this.at(a1, y1, o1), [0, y0 * r, (o1 - o0) * r, y1 * r], p.tile, [side, side, t, t], p.glow);
    const l = lid ?? scale3(t, 1.12);
    quad(s, this.at(a0, y1, o1), this.at(a1, y1, o1), this.at(a1, y1, o0), this.at(a0, y1, o0), [a0 * r, 0, a1 * r, (o1 - o0) * r], p.tile, [l, l, l, l], p.glow);
  }
  /** On the ground in front. */
  lay(a: number, y: number, o: number, w: number, d: number, p: Paint): void {
    quad(this.shape(a), this.at(a - w / 2, y, o + d / 2), this.at(a + w / 2, y, o + d / 2), this.at(a + w / 2, y, o - d / 2), this.at(a - w / 2, y, o - d / 2), [0, 0, 1, 1], p.tile, [p.c, p.c, p.c, p.c], p.glow);
  }
  put(id: string, a: number, y: number, o = 0, extra: { yaw?: number; tint?: number; scale?: number } = {}): void {
    const p = this.at(a, y, o);
    this.b.add(part(id), p[0], p[1], p[2], (this.dir === 's' ? 0 : this.dir === 'w' ? -Math.PI / 2 : Math.PI / 2) + (extra.yaw ?? 0), { ...extra, peek: this.peek });
  }
}

interface Run {
  face: Face;
  a0: number;
  a1: number;
  y0: number;
  y1: number;
}

export class Skin {
  readonly b = new Bake();
  private g;
  private lampsIn = new Map<Room, number>();
  constructor(
    readonly p: Plan,
    readonly f: Field,
    readonly kit: Kit,
  ) {
    this.g = p.grid;
  }

  build(): Bake {
    this.floors();
    this.steps();
    this.walls();
    this.roofs();
    this.rails();
    this.ways();
    for (const q of this.p.parts) this.b.add(part(q.id), q.x, q.y, q.z, q.yaw, q);
    for (const q of this.p.peek) this.b.add(part(q.id), q.x, q.y, q.z, q.yaw, { ...q, peek: true });
    return this.b;
  }

  /** Height of whatever is on top of a cell. */
  private topAt(i: number): number {
    if (i < 0) return NaN;
    return this.p.kind[i] === OUT ? this.f.top[i] : Math.min(this.p.nw[i], this.p.se[i], this.p.sw[i], this.p.ne[i]);
  }

  // ─────────────── floors ───────────────

  private floors(): void {
    const { p, g, kit } = this;
    const covers = p.skins.map((s) => kit.floors[s] ?? kit.floors.floor);
    /** Soft dark where a corner meets something tall. */
    const shade = (x: number, z: number, y: number): number => {
      let n = 0;
      for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
        const i = g.index(x + dx, z + dz);
        if (i < 0) continue;
        if (p.kind[i] === OUT) n += this.f.top[i] > y + 0.9 ? 1 : 0;
        else if (p.kind[i] === TAKEN) n += 0.55;
      }
      return n > 2.5 ? 0.6 : n > 1.4 ? 0.7 : n > 0.4 ? 0.84 : 1;
    };
    for (let z = 0; z < g.h; z++)
      for (let x = 0; x < g.w; x++) {
        const i = z * g.w + x;
        if (p.kind[i] === OUT) continue;
        const own = p.own[i];
        const link = own >= 200 ? p.links[own - 200] : null;
        if (link && link.kind === 'stairs' && Math.abs(link.yb - link.ya) > 0.3) continue;
        const wx = x + g.ox;
        const wz = z + g.oz;
        const room = link ? null : p.rooms[own - 1];
        const c = covers[p.skin[i]];
        const sx = Math.floor(wx / 2);
        const sz = Math.floor(wz / 2);
        const slab = (sx + sz) & 1;
        const k = 0.95 + hash(sx, sz, 3) * 0.09;
        const base = c3(slab ? c.a : c.b, k);
        const warm: C3 = [1.06, 1, 0.92];
        const at = (vx: number, vz: number, y: number): C3 => {
          let m = shade(vx, vz, y);
          const t = room ? p.offTrail(room, vx, vz) : 0;
          const w = Math.max(0, 1 - Math.max(0, t - 0.5) / 1.3) * kit.worn;
          m *= 1 + w;
          return [Math.min(1, base[0] * m * (w ? 1 + (warm[0] - 1) * (w / kit.worn) : 1)), Math.min(1, base[1] * m), Math.min(1, base[2] * m * (w ? 1 + (warm[2] - 1) * (w / kit.worn) : 1))];
        };
        const r = c.uv;
        const s = this.b.at(wx + 0.5, wz + 0.5);
        quad(s, [wx, p.sw[i], wz + 1], [wx + 1, p.se[i], wz + 1], [wx + 1, p.ne[i], wz], [wx, p.nw[i], wz], [wx * r, -(wz + 1) * r, (wx + 1) * r, -wz * r], c.tile, [at(wx, wz + 1, p.sw[i]), at(wx + 1, wz + 1, p.se[i]), at(wx + 1, wz, p.ne[i]), at(wx, wz, p.nw[i])]);
      }
    // steps inside rooms
    for (const q of p.rooms) for (const b of q.tpl.bands ?? []) this.flight('z', q.x0, q.x0 + q.w, q.z0 - b.v - b.len, q.z0 - b.v, p.roomY(q, b.v), p.roomY(q, b.v + b.len));
  }

  private steps(): void {
    for (const l of this.p.links) if (l.kind === 'stairs' && Math.abs(l.yb - l.ya) > 0.3) this.flight(l.axis, l.x0, l.x1, l.z0, l.z1, l.ya, l.yb);
  }
  /** Treads and risers over a sloping bit of floor. `ya` is the south (or west) end. */
  private flight(axis: 'x' | 'z', x0: number, x1: number, z0: number, z1: number, ya: number, yb: number): void {
    const { b, kit } = this;
    const len = axis === 'z' ? z1 - z0 : x1 - x0;
    const n = Math.max(2, Math.round(Math.abs(yb - ya) / 0.25));
    const h = (yb - ya) / n;
    const d = len / n;
    const tread = c3(kit.steps.tread);
    const dim = c3(kit.steps.tread, 0.8);
    const riser = c3(kit.steps.riser);
    const nose = c3(kit.steps.nose);
    const t = kit.steps.tile;
    for (let i = 0; i < n; i++) {
      const y = ya + (i + 0.5) * h;
      const y0 = y - Math.abs(h);
      const up = h > 0;
      if (axis === 'z') {
        const s1 = z1 - i * d;
        const s0 = s1 - d;
        const s = b.at((x0 + x1) / 2, s0);
        quad(s, [x0, y, s1], [x1, y, s1], [x1, y, s0], [x0, y, s0], [x0 / 2, 0, x1 / 2, d / 2], t, [tread, tread, up ? dim : tread, up ? dim : tread]);
        if (up) {
          quad(s, [x0, y0, s1], [x1, y0, s1], [x1, y, s1], [x0, y, s1], [x0 / 2, 0, x1 / 2, 0.12], 'grime', [riser, riser, riser, riser]);
          quad(s, [x0, y + 0.008, s1], [x1, y + 0.008, s1], [x1, y + 0.008, s1 - 0.09], [x0, y + 0.008, s1 - 0.09], [x0, 0, x1, 0.1], 'grime', [nose, nose, nose, nose]);
        } else quad(s, [x0, y + 0.008, s0 + 0.09], [x1, y + 0.008, s0 + 0.09], [x1, y + 0.008, s0], [x0, y + 0.008, s0], [x0, 0, x1, 0.1], 'grime', [nose, nose, nose, nose]);
      } else {
        const a0 = x0 + i * d;
        const a1 = a0 + d;
        const s = b.at(a0, (z0 + z1) / 2);
        quad(s, [a0, y, z1], [a1, y, z1], [a1, y, z0], [a0, y, z0], [0, z0 / 2, d / 2, z1 / 2], t, [tread, tread, dim, dim]);
        const e = up ? a0 : a1;
        const e2 = up ? a0 + 0.09 : a1 - 0.09;
        quad(s, [Math.min(e, e2), y + 0.008, z1], [Math.max(e, e2), y + 0.008, z1], [Math.max(e, e2), y + 0.008, z0], [Math.min(e, e2), y + 0.008, z0], [0, 0, 0.1, z1 - z0], 'grime', [nose, nose, nose, nose]);
        if (up) quad(s, [a0, y0, z0], [a0, y0, z1], [a0, y, z1], [a0, y, z0], [0, 0, 1, 0.12], 'grime', [riser, riser, riser, riser]);
        else quad(s, [a1, y0, z1], [a1, y0, z0], [a1, y, z0], [a1, y, z1], [0, 0, 1, 0.12], 'grime', [riser, riser, riser, riser]);
      }
    }
  }

  // ─────────────── walls ───────────────

  /** Every place where one cell stands higher than its neighbour, joined into runs. */
  private walls(): void {
    const { p, g, b } = this;
    const flush = (r: { dir: 's' | 'e' | 'w'; plane: number; from: number; to: number; y0: number; y1: number; room: Room | null; inner: boolean } | null) => {
      if (!r) return;
      const face = new Face(b, r.dir, r.plane);
      const run: Run = { face, a0: r.dir === 'e' ? -r.to : r.from, a1: r.dir === 'e' ? -r.from : r.to, y0: r.y0, y1: r.y1 };
      if (r.inner) this.inner(run, r.room);
      else this.outer(run);
    };
    type R = Parameters<typeof flush>[0];
    const scan = (outer: number, inner: number, dir: 's' | 'e' | 'w', pick: (o: number, i: number) => { hi: number; lo: number; plane: number; pos: number }) => {
      for (let o = 0; o < outer; o++) {
        let cur: R = null;
        for (let i = 0; i < inner; i++) {
          const { hi, lo, plane, pos } = pick(o, i);
          let next: R = null;
          if (hi >= 0 && lo >= 0) {
            const y1 = this.topAt(hi);
            const y0 = this.topAt(lo);
            const low = p.kind[lo] !== OUT;
            // floors meeting floors only differ where there are steps
            if (y1 > y0 + 0.02 && !(low && p.kind[hi] !== OUT)) {
              const own = p.own[lo];
              const inner = low && y1 > y0 + 0.9;
              next = { dir, plane, from: pos, to: pos + 1, y0: low ? y0 - 0.02 : y0, y1, room: own && own < 200 ? p.rooms[own - 1] : null, inner };
            }
          }
          const c = cur;
          if (c && next && c.y1 === next.y1 && c.inner === next.inner && c.room === next.room && (c.y0 === next.y0 || (c.inner && Math.abs(c.y0 - next.y0) < 1.2))) {
            c.to = next.to;
            c.y0 = Math.min(c.y0, next.y0);
          } else {
            flush(cur);
            cur = next;
          }
        }
        flush(cur);
      }
    };
    const id = (x: number, z: number) => (x < 0 || z < 0 || x >= g.w || z >= g.h ? -1 : z * g.w + x);
    scan(g.h, g.w, 's', (z, x) => ({ hi: id(x, z), lo: id(x, z + 1), plane: z + 1 + g.oz, pos: x + g.ox }));
    scan(g.w, g.h, 'w', (x, z) => ({ hi: id(x, z), lo: id(x - 1, z), plane: x + g.ox, pos: z + g.oz }));
    scan(g.w, g.h, 'e', (x, z) => ({ hi: id(x, z), lo: id(x + 1, z), plane: x + 1 + g.ox, pos: z + g.oz }));
  }

  private lit(room: Room | null, x: number, y: number, z: number, r: number, color: number, o: { flicker?: number; halo?: number; cone?: number } = {}): void {
    if (room) {
      const n = this.lampsIn.get(room) ?? 0;
      if (n >= 3) return;
      this.lampsIn.set(room, n + 1);
    }
    this.p.lamps.push({ x, y, z, r, color, flicker: o.flicker ?? 0, halo: o.halo, cone: o.cone });
  }

  /** A wall you can stand next to. */
  private inner(r: Run, room: Room | null): void {
    const rng = makeRng((Math.round(r.a0 * 31 + r.face.plane * 977 + r.y1 * 13) ^ this.p.seed) >>> 0);
    const taken = room && r.face.dir === 's' ? (this.p.mounts.get(room) ?? []) : [];
    const free = (a: number, w: number) => !taken.some((m) => a + w / 2 > m.x0 - 0.1 && a - w / 2 < m.x1 + 0.1);
    if (this.kit.id === 'residential') this.home(r, room, rng, free);
    else if (this.kit.id === 'heating') this.heat(r, room, rng, free);
    else this.roofside(r, room, rng, free);
  }

  private bays(r: Run, size = 3): number[] {
    const len = r.a1 - r.a0;
    const n = Math.max(1, Math.round(len / size));
    return Array.from({ length: n }, (_, i) => r.a0 + (len * (i + 0.5)) / n);
  }

  pane(f: Face, a: number, y: number, w: number, h: number, lit: boolean, o = 0.05, tint: C3 = W): void {
    f.box(a - w / 2 - 0.07, a + w / 2 + 0.07, y - h / 2 - 0.07, y + h / 2 + 0.07, 0, o, { tile: 'grime', c: c3(0xb4aaa0), top: c3(0xd0c6b4) });
    f.quad(a - w / 2, a + w / 2, y - h / 2, y + h / 2, o + 0.012, { tile: lit ? 'windowlit' : 'window', c: lit ? tint : c3(0xb0b4c0), uv: 0, glow: lit ? 0.92 : 0.12 });
    f.box(a - w / 2 - 0.12, a + w / 2 + 0.12, y - h / 2 - 0.14, y - h / 2 - 0.06, 0, o + 0.14, { tile: 'concrete', c: c3(0xb8aea8) });
  }

  private home(r: Run, room: Room | null, rng: Rng, free: (a: number, w: number) => boolean): void {
    const f = r.face;
    const inside = !!room?.tpl.inside;
    const len = r.a1 - r.a0;
    const floors = Math.max(1, Math.round((r.y1 - r.y0) / STOREY));
    const shade = f.dir === 's' ? 1 : 0.86;
    const tone = [0xc8b89c, 0x9aacb8, 0xb8a49c][Math.floor(hash(Math.floor(f.plane), room?.i ?? 9, 4) * 3)];
    for (let k = 0; k < floors; k++) {
      const y0 = r.y0 + k * STOREY;
      const y1 = k === floors - 1 ? r.y1 : y0 + STOREY;
      if (inside && k === 0) {
        const n = Math.max(1, Math.round(len / 2.6));
        for (let i = 0; i < n; i++) f.quad(r.a0 + (len * i) / n, r.a0 + (len * (i + 1)) / n, y0, y1, 0, { tile: 'halfwall', c: c3(0xe0d8d0, shade), top: c3(0xfff8ea, shade), uv: 0 });
      } else {
        const n = Math.max(1, Math.round(len / 3));
        for (let i = 0; i < n; i++) {
          const v = 0.94 + hash(i, k, Math.round(f.plane)) * 0.12;
          f.quad(r.a0 + (len * i) / n, r.a0 + (len * (i + 1)) / n, y0, y1, 0, { tile: 'panel', c: c3(tone, 0.78 * v * shade), top: c3(tone, 1.04 * v * shade), uv: 0 });
        }
        if (k === 0) f.quad(r.a0, r.a1, y0, y0 + 0.95, 0.012, { tile: 'grime', c: c3(0x5a6c84, 0.72 * shade), top: c3(0x7088a4, shade), uv: 0.4 }), f.quad(r.a0, r.a1, y0 + 0.95, y0 + 1.03, 0.014, { tile: 'plain', c: c3(0xe0d4b4, shade) });
      }
    }
    f.box(r.a0, r.a1, r.y0, r.y0 + 0.14, 0, 0.05, { tile: 'grime', c: c3(inside ? 0x4a5468 : 0x5a5058) });
    f.box(r.a0, r.a1, r.y1 - 0.16, r.y1 + 0.03, 0, 0.12, { tile: 'concrete', c: c3(0x9c9290), top: c3(0xc4bab0) }, c3(0xb4aaa4));
    const south = f.dir === 's';
    this.bays(r).forEach((a, i) => {
      const w = len / this.bays(r).length;
      for (let k = 0; k < floors; k++) {
        const y = r.y0 + k * STOREY;
        const t = rng();
        if (k === 0 && !free(a, Math.min(w, 2))) continue;
        if (w < 1.7) continue;
        if (k === 0 && t < (inside ? 0.42 : 0.34)) this.door(f, a, y, room, rng, south);
        else if (k === 0 && inside) {
          if (t < 0.56) f.put('radiator', a, y);
          else if (t < 0.7 && south) f.put('meters', a, y);
          else if (t < 0.78 && south) f.put('board', a, y);
          else if (t < 0.86) f.put('chutehatch', a, y);
        } else if (t < 0.93) {
          const lit = rng.chance(south ? 0.55 : 0.4);
          const wide = rng.chance(0.35) ? 1.7 : 1.25;
          const wy = y + 1.72;
          this.pane(f, a, wy, wide, 1.2, lit);
          if (lit && k === 0) {
            const p = f.at(a, wy - 0.2, 0.7);
            this.lit(room, p[0], p[1], p[2], 5.5, APRICOT, { halo: 0.45, cone: 0 });
          }
          // one in ten is somebody's own
          const q = rng();
          if (q < 0.16) f.put('pots', a + 0.3, wy - 0.68, 0.12, { scale: 0.8 });
          else if (q < 0.26) for (let j = 0; j < 4; j++) f.box(a - 0.5 + j * 0.24, a - 0.36 + j * 0.24, wy - 0.68, wy - 0.44, 0.06, 0.18, { tile: 'glass', c: c3([0xd0a050, 0xb06068, 0x90a860, 0xd0c8b0][j]) });
          else if (q < 0.34) f.put('dish', a + wide / 2 + 0.35, wy - 0.6, 0.1);
          else if (q < 0.42 && k > 0) {
            f.box(a - 1, a + 1, y + 0.02, y + 0.14, 0, 0.8, { tile: 'concrete', c: c3(0x9c9290) });
            f.box(a - 1, a + 1, y + 0.14, y + 0.95, 0.74, 0.8, { tile: 'corrugated', c: c3([0x8aa4b8, 0xb89868, 0x9c7078][i % 3]), uv: 1 });
          }
        }
      }
    });
    if (inside && len > 4) f.box(r.a0, r.a1, r.y0 + 2.28, r.y0 + 2.4, 0.05, 0.17, { tile: 'pipe', c: c3(0xa89880), uv: 1 });
  }

  private door(f: Face, a: number, y: number, room: Room | null, rng: Rng, south: boolean): void {
    const c = [0xb87880, 0x7c98b4, 0xa08460, 0x8c9c78, 0xb0a090][Math.floor(rng() * 5)];
    f.box(a - 0.62, a + 0.62, y, y + 2.2, 0, 0.07, { tile: 'grime', c: c3(0xb8ac9c), top: c3(0xd4c8b0) });
    f.quad(a - 0.5, a + 0.5, y + 0.02, y + 2.1, 0.085, { tile: 'door', c: c3(c, 0.85), top: c3(c, 1.1), uv: 0 });
    f.lay(a, y + 0.03, 0.42, 0.9, 0.5, { tile: 'carpet', c: c3([0xffffff, 0xb8c0d0, 0xd0c0a0][Math.floor(rng() * 3)]) });
    if (rng.chance(0.6)) for (const d of [0.62, 0.8]) f.box(a + d - 0.06, a + d + 0.06, y, y + 0.1, 0.18, 0.44, { tile: 'leather', c: c3([0x3a3440, 0x6a4a3c, 0x7a3a48][Math.floor(rng() * 3)]) });
    if (rng.chance(south ? 0.75 : 0.5)) {
      f.put('bulb', a, y + 2.42);
      const p = f.at(a, y + 2.35, 0.4);
      this.lit(room, p[0], p[1], p[2], 5.5, APRICOT, { halo: 0.7, cone: 0.35 });
    }
  }

  private heat(r: Run, room: Room | null, rng: Rng, free: (a: number, w: number) => boolean): void {
    const f = r.face;
    const len = r.a1 - r.a0;
    const south = f.dir === 's';
    const k = south ? 1 : 0.84;
    f.quad(r.a0, r.a1, r.y0, r.y1, 0, { tile: 'brick', c: c3(0x5c3c34, k), top: c3(0x94685a, k), uv: 0.5 });
    // soot up to the shoulder, then a painted line that was once yellow
    f.quad(r.a0, r.a1, r.y0, r.y0 + 1.1, 0.012, { tile: 'grime', c: c3(0x40302e, k), top: c3(0x6a5048, k), uv: 0.4 });
    f.quad(r.a0, r.a1, r.y0 + 1.1, r.y0 + 1.18, 0.014, { tile: 'grime', c: c3(0xc89c3c, k), uv: 0.5 });
    f.box(r.a0, r.a1, r.y0, r.y0 + 0.16, 0, 0.06, { tile: 'concrete', c: c3(0x4a3c3a) });
    f.box(r.a0, r.a1, r.y1 - 0.2, r.y1 + 0.02, 0, 0.14, { tile: 'steel', c: c3(0x6a5c58), top: c3(0x8a7a72) }, c3(0x7c6c66));
    for (let a = r.a0 + 1.5; a < r.a1 - 0.5; a += 3) f.box(a - 0.14, a + 0.14, r.y0, r.y1 - 0.2, 0, 0.1, { tile: 'rust', c: c3(0x7c6058, k), top: c3(0xa08478, k), uv: 0.5 });
    // a run of pipe the whole way along, wherever there is a wall
    const py = r.y0 + 2.12;
    if (len >= 2) {
      const bar = (y: number, o: number, rad: number, c: number, tile: 'canvas' | 'pipe') => {
        // an octagon would cost four times as much and look the same from here
        f.box(r.a0, r.a1, y - rad, y + rad, o - rad, o + rad, { tile, c: c3(c, 0.7), top: c3(c), uv: 1 }, c3(c, 1.1));
      };
      if (hash(Math.round(f.plane), room?.i ?? 0, 8) > 0.3) {
        bar(py, 0.26, 0.14, 0xc8b48c, 'canvas');
        for (let a = r.a0 + 0.8; a < r.a1; a += 1.6) f.box(a - 0.05, a + 0.05, py - 0.17, py + 0.17, 0.08, 0.43, { tile: 'steel', c: c3(0x7c6c58) });
      }
      if (hash(Math.round(f.plane), room?.i ?? 0, 9) > 0.4) bar(py - 0.36, 0.18, 0.07, 0xa8604c, 'pipe');
    }
    for (const a of this.bays(r)) {
      if (len < 2.4 || !free(a, 2)) continue;
      const t = rng();
      if (r.y1 - r.y0 > 4.2) {
        // high slots of firelight
        const wy = r.y0 + 4;
        f.box(a - 0.75, a + 0.75, wy - 0.36, wy + 0.36, 0, 0.08, { tile: 'steel', c: c3(0x4a3c3a) });
        f.quad(a - 0.64, a + 0.64, wy - 0.26, wy + 0.26, 0.09, { tile: 'vent', c: c3(0xffb060), uv: 0, glow: 0.8 });
      }
      if (t < 0.2) f.put('furnace', a, r.y0), this.glow(f, a, r.y0 + 0.9, 0.9, room, 0xff8a3c, 6);
      else if (t < 0.34) f.put('gauges', a, r.y0), this.glow(f, a, r.y0 + 2.2, 0.5, room, APRICOT, 5);
      else if (t < 0.46) f.put('ladder', a, r.y0);
      else if (t < 0.56) f.put('buckets', a, r.y0);
      else if (t < 0.64) f.put('hosereel', a, r.y0);
      else if (t < 0.74 && south) f.put('pressuredoor', a, r.y0), this.glow(f, a, r.y0 + 2.4, 0.4, room, APRICOT, 5);
      else if (t < 0.86) f.put('bulb', a, r.y0 + 2.55), this.glow(f, a, r.y0 + 2.5, 0.4, room, APRICOT, 5.5);
    }
  }
  private glow(f: Face, a: number, y: number, o: number, room: Room | null, color: number, r: number): void {
    const p = f.at(a, y, o);
    this.lit(room, p[0], p[1], p[2], r, color, { halo: 0.7, cone: 0 });
  }

  private roofside(r: Run, room: Room | null, rng: Rng, free: (a: number, w: number) => boolean): void {
    const f = r.face;
    const len = r.a1 - r.a0;
    const south = f.dir === 's';
    const k = south ? 1 : 0.86;
    const floors = Math.max(1, Math.round((r.y1 - r.y0) / STOREY));
    const tone = [0x8088a0, 0x8a8094, 0x78869c][Math.floor(hash(Math.floor(f.plane), room?.i ?? 9, 4) * 3)];
    const n = Math.max(1, Math.round(len / 3));
    for (let j = 0; j < floors; j++) {
      const y0 = r.y0 + j * STOREY;
      const y1 = j === floors - 1 ? r.y1 : y0 + STOREY;
      for (let i = 0; i < n; i++) {
        const v = 0.93 + hash(i, j, Math.round(f.plane)) * 0.13;
        f.quad(r.a0 + (len * i) / n, r.a0 + (len * (i + 1)) / n, y0, y1, 0, { tile: 'panel', c: c3(tone, 0.72 * v * k), top: c3(tone, 1.05 * v * k), uv: 0 });
      }
    }
    // snow blown against the foot of the wall, and lying along the top
    f.box(r.a0, r.a1, r.y0, r.y0 + 0.16, 0, 0.3, { tile: 'snow', c: c3(0x8894ac), top: c3(0xb4c0d4) }, c3(0xb8c4d6));
    f.box(r.a0, r.a1, r.y1 - 0.1, r.y1 + 0.1, 0, 0.16, { tile: 'snow', c: c3(0xa4b0c6), top: c3(0xccd6e4) }, c3(0xccd6e4));
    for (const a of this.bays(r)) {
      if (len < 2.4 || !free(a, 2)) continue;
      for (let j = 0; j < floors; j++) {
        const y = r.y0 + j * STOREY;
        const t = rng();
        if (j === 0 && t < 0.2) this.door(f, a, y, room, rng, south);
        else if (t < 0.62) {
          const lit = rng.chance(0.5);
          this.pane(f, a, y + 1.72, 1.3, 1.1, lit);
          f.box(a - 0.72, a + 0.72, y + 1.1, y + 1.2, 0.04, 0.22, { tile: 'snow', c: c3(0xc4d0e0) });
          if (lit && j === 0) this.glow(f, a, y + 1.5, 0.7, room, APRICOT, 5.5);
        } else if (t < 0.74) f.put('vent', a, y + 1.4, 0.1, { scale: 0.9 });
        else if (t < 0.84 && j === 0) f.put('bulb', a, y + 2.35), this.glow(f, a, y + 2.3, 0.4, room, APRICOT, 5.5);
      }
    }
  }

  /** A wall across the gap or below: cheap, but never blank. */
  private outer(r: Run): void {
    const { kit, p } = this;
    const c = kit.city;
    const f = r.face;
    const len = r.a1 - r.a0;
    const h = r.y1 - r.y0;
    const s = Math.round(f.plane) * 3 + (f.dir === 's' ? 0 : 1);
    const q0 = Math.floor(r.a0 / 9);
    const tone = c.colors[Math.floor(hash(q0, s, p.seed) * c.colors.length)];
    const k = f.dir === 's' ? 0.92 : 0.74;
    f.quad(r.a0, r.a1, r.y0, r.y1, 0, { tile: c.tile, c: c3(tone, 0.62 * k), top: c3(tone, k), uv: c.uv });
    if (h < 0.5) return;
    f.box(r.a0, r.a1, r.y1 - 0.14, r.y1 + 0.02, 0, 0.1, { tile: kit.id === 'roofs' ? 'snow' : 'concrete', c: c3(tone, 1.05), top: c3(tone, 1.3) });
    if (h < 1.6 || len < 1.5) return;
    const n = Math.max(1, Math.round(len / 2.8));
    for (let i = 0; i < n; i++) {
      const a = r.a0 + (len * (i + 0.5)) / n;
      for (let y = r.y1 - 1.35, j = 0; y > r.y0 + 0.75 && j < 5; y -= STOREY, j++) {
        const v = hash(Math.round(a * 3), Math.round(y * 3), s);
        const lit = v < c.lit;
        if (c.window === 'slot') {
          if (v > 0.6) continue;
          f.quad(a - 0.62, a + 0.62, y - 0.24, y + 0.24, 0.02, { tile: 'vent', c: lit ? c3(0xff9a48) : c3(0x4c3e3e), uv: 0, glow: lit ? 0.85 : 0 });
          continue;
        }
        if (v > 0.93) continue;
        f.quad(a - 0.66, a + 0.66, y - 0.6, y + 0.6, 0.02, { tile: lit ? 'windowlit' : v > 0.75 ? 'curtain' : 'window', c: lit ? mix3(W, c3(0xffc890), v * 3) : c3(c.dark, 0.9), uv: 0, glow: lit ? 0.9 : 0.05 });
        if (hash(Math.round(a * 5), j, s + 7) < c.ledge) {
          f.box(a - 0.95, a + 0.95, y - 1, y - 0.88, 0, 0.7, { tile: 'concrete', c: c3(0x8c8288) });
          f.box(a - 0.95, a + 0.95, y - 0.88, y - 0.2, 0.62, 0.7, { tile: 'corrugated', c: c3([0x7c94a8, 0xa88c64, 0x8c6870, 0x7c8c74][Math.floor(v * 40) % 4]), uv: 1 });
        }
      }
    }
  }

  // ─────────────── roofs ───────────────

  private roofs(): void {
    const { p, g, f, kit, b } = this;
    const done = new Uint8Array(g.w * g.h);
    for (let z = 0; z < g.h; z++)
      for (let x = 0; x < g.w; x++) {
        const i = z * g.w + x;
        if (p.kind[i] !== OUT || done[i] || Number.isNaN(f.top[i])) continue;
        const y = f.top[i];
        const same = (a: number, c: number) => a < g.w && c < g.h && !done[c * g.w + a] && p.kind[c * g.w + a] === OUT && f.top[c * g.w + a] === y;
        let w = 1;
        while (w < 6 && same(x + w, z)) w++;
        let d = 1;
        grow: while (d < 6) {
          for (let k = 0; k < w; k++) if (!same(x + k, z + d)) break grow;
          d++;
        }
        for (let c = 0; c < d; c++) for (let a = 0; a < w; a++) done[(z + c) * g.w + x + a] = 1;
        const wx = x + g.ox;
        const wz = z + g.oz;
        const drop = f.ref[i] - y;
        const deep = kit.deep;
        const v = 0.9 + hash(wx, wz, 2) * 0.2;
        if (deep && drop > deep.from) b.flat(wx, wz, wx + w, wz + d, y, { tile: deep.tile, c: c3(deep.color, v), uv: 0.35, glow: deep.glow });
        else b.flat(wx, wz, wx + w, wz + d, y, { tile: kit.roof.tile, c: c3((wx + wz) & 1 ? kit.roof.a : kit.roof.b, v), uv: kit.roof.uv });
        if (deep && drop > deep.from) continue;
        // something on it
        const cx = wx + w / 2;
        const cz = wz + d / 2;
        const head = f.cap[i] - y;
        if (w < 2 || d < 1) continue;
        let t = hash(wx, wz, 11 + p.seed);
        for (const [id, chance] of kit.roofBits) {
          t -= chance * (f.zone[i] === 1 ? 1.5 : 1);
          if (t > 0) continue;
          const tall = PARTS[id]?.peek || id === 'aerial' || id === 'mastred';
          if ((tall && head < 3.4) || (id === 'line4' && w < 5) || head < 0.8) break;
          b.add(part(id), cx, y, cz, id === 'line4' || id === 'chimney' ? 0 : (hash(wx, wz, 12) - 0.5) * 0.7);
          break;
        }
      }
  }

  // ─────────────── railings ───────────────

  private rails(): void {
    const { p, g, f } = this;
    const low = (i: number, y: number) => i >= 0 && p.kind[i] === OUT && f.zone[i] !== 5 && !(f.top[i] > y + 0.6);
    // along each side of every room and link, cell by cell, joined while straight
    const seg = (dir: 'n' | 's' | 'e' | 'w', cells: { a: V3; b: V3; on: boolean }[]) => {
      let from: V3 | null = null;
      let to: V3 | null = null;
      for (const c of [...cells, { a: [0, 0, 0] as V3, b: [0, 0, 0] as V3, on: false }]) {
        const dy = (p2: V3, q: V3) => (p2[1] - q[1]) / Math.max(0.001, Math.hypot(p2[0] - q[0], p2[2] - q[2]));
        if (c.on && from && to && Math.abs(dy(c.b, c.a) - dy(to, from)) < 0.01) {
          to = c.b;
          continue;
        }
        if (from && to) this.rail(dir, from, to);
        from = c.on ? c.a : null;
        to = c.on ? c.b : null;
      }
    };
    const areas = [...p.rooms.map((q) => [q.x0, q.z0 - q.d, q.x0 + q.w, q.z0]), ...p.links.map((l) => [l.x0, l.z0, l.x1, l.z1])];
    for (const [x0, z0, x1, z1] of areas) {
      const edge = (dir: 'n' | 's' | 'e' | 'w') => {
        const out: { a: V3; b: V3; on: boolean }[] = [];
        if (dir === 'n' || dir === 's') {
          const z = dir === 's' ? z1 - 1 : z0;
          for (let x = x0; x < x1; x++) {
            const i = g.index(x + 0.5, z + 0.5);
            const y = dir === 's' ? p.sw[i] : p.nw[i];
            const e = dir === 's' ? z + 1 : z;
            out.push({ a: [x, y, e], b: [x + 1, dir === 's' ? p.se[i] : p.ne[i], e], on: low(g.index(x + 0.5, z + 0.5 + (dir === 's' ? 1 : -1)), y) });
          }
        } else {
          const x = dir === 'e' ? x1 - 1 : x0;
          for (let z = z0; z < z1; z++) {
            const i = g.index(x + 0.5, z + 0.5);
            const e = dir === 'e' ? x + 1 : x;
            const ya = dir === 'e' ? p.ne[i] : p.nw[i];
            const yb = dir === 'e' ? p.se[i] : p.sw[i];
            out.push({ a: [e, ya, z], b: [e, yb, z + 1], on: low(g.index(x + 0.5 + (dir === 'e' ? 1 : -1), z + 0.5), Math.min(ya, yb)) });
          }
        }
        seg(dir, out);
      };
      (['n', 's', 'e', 'w'] as const).forEach(edge);
    }
  }

  /** A wall with a sloping top from a to b, `t` thick, standing just outside the edge. */
  private curb(dir: 'n' | 's' | 'e' | 'w', a: V3, b: V3, y0: number, y1: number, t: number, out: number, p: Paint, lid: C3): void {
    const s = this.b.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    const nx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0;
    const nz = dir === 's' ? 1 : dir === 'n' ? -1 : 0;
    const P = (q: V3, y: number, o: number): V3 => [q[0] + nx * o, q[1] + y, q[2] + nz * o];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const r = p.uv ?? 0.5;
    const lo = p.c;
    const hi = p.top ?? p.c;
    const uv: [number, number, number, number] = [0, y0 * r, len * r, y1 * r];
    const top: [C3, C3, C3, C3] = [lid, lid, lid, lid];
    const col: [C3, C3, C3, C3] = [lo, lo, hi, hi];
    const i = out;
    const o = out + t;
    if (dir === 's') {
      quad(s, P(a, y0, o), P(b, y0, o), P(b, y1, o), P(a, y1, o), uv, p.tile, col, p.glow);
      quad(s, P(a, y1, o), P(b, y1, o), P(b, y1, i), P(a, y1, i), [0, 0, len * r, t * r], p.tile, top, p.glow);
    } else if (dir === 'n') {
      quad(s, P(a, y0, i), P(b, y0, i), P(b, y1, i), P(a, y1, i), uv, p.tile, col, p.glow);
      quad(s, P(a, y1, i), P(b, y1, i), P(b, y1, o), P(a, y1, o), [0, 0, len * r, t * r], p.tile, top, p.glow);
    } else {
      // a is the north end, b the south end
      const xi = P(a, 0, i)[0];
      const xo = P(a, 0, o)[0];
      const l = Math.min(xi, xo);
      const h = Math.max(xi, xo);
      quad(s, [l, a[1] + y0, a[2]], [l, b[1] + y0, b[2]], [l, b[1] + y1, b[2]], [l, a[1] + y1, a[2]], uv, p.tile, col, p.glow);
      quad(s, [h, b[1] + y0, b[2]], [h, a[1] + y0, a[2]], [h, a[1] + y1, a[2]], [h, b[1] + y1, b[2]], uv, p.tile, col, p.glow);
      quad(s, [l, b[1] + y1, b[2]], [h, b[1] + y1, b[2]], [h, a[1] + y1, a[2]], [l, a[1] + y1, a[2]], [0, 0, t * r, len * r], p.tile, top, p.glow);
      quad(s, [l, b[1] + y0, b[2]], [h, b[1] + y0, b[2]], [h, b[1] + y1, b[2]], [l, b[1] + y1, b[2]], [0, y0 * r, t * r, y1 * r], p.tile, col, p.glow);
    }
  }

  private rail(dir: 'n' | 's' | 'e' | 'w', a: V3, b: V3): void {
    const id = this.kit.id;
    const s = this.b.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const nx = dir === 'e' ? 0.12 : dir === 'w' ? -0.12 : 0;
    const nz = dir === 's' ? 0.12 : dir === 'n' ? -0.12 : 0;
    const P = (k: number, y: number): V3 => [a[0] + (b[0] - a[0]) * k + nx, a[1] + (b[1] - a[1]) * k + y, a[2] + (b[2] - a[2]) * k + nz];
    const posts = (every: number, h: number, t: number, color: number, tile: 'grime' | 'plank' | 'hazard' = 'grime') => {
      const n = Math.max(1, Math.round(len / every));
      for (let i = 0; i <= n; i++) {
        const q = P(i / n, h / 2);
        s.box(t, h, t, { at: q, color, tile });
      }
    };
    if (id === 'residential') {
      const h = dir === 's' ? 0.42 : 0.55;
      this.curb(dir, a, b, -0.05, h, 0.24, 0, { tile: 'concrete', c: c3(0x7c7280), top: c3(0xa49aa0), uv: 0.5 }, c3(0xc8bcb0));
      if (dir !== 's') s.bar(P(0, h + 0.42), P(1, h + 0.42), 0.045, { color: 0x7894ac, tile: 'enamel' }), posts(2, h + 0.42, 0.07, 0x5c7088);
      else if (len > 5 && hash(Math.round(a[0]), Math.round(a[2]), 6) > 0.5) this.b.add(part('pots'), a[0] + len * 0.3, a[1] + h, a[2] + 0.12);
    } else if (id === 'heating') {
      this.curb(dir, a, b, -0.05, 0.16, 0.1, 0.04, { tile: 'hazard', c: W, uv: 1 }, c3(0xc89c40));
      const top = dir === 's' ? 0.62 : 0.98;
      s.bar(P(0, top), P(1, top), 0.05, { color: 0xd8a838, tile: 'enamel' });
      if (dir !== 's') s.bar(P(0, 0.54), P(1, 0.54), 0.035, { color: 0x9a7c3c, tile: 'enamel' });
      posts(1.6, top, 0.08, 0x8c6c34);
    } else {
      this.curb(dir, a, b, -0.05, 0.36, 0.3, 0, { tile: 'brick', c: c3(0x5c5468), top: c3(0x84788c), uv: 0.5 }, c3(0xbcc8da));
      if (dir !== 's') s.bar(P(0, 0.95), P(1, 0.95), 0.032, { color: 0x949cb0, tile: 'cable' }), posts(2.4, 0.98, 0.07, 0x6c7088);
    }
  }

  // ─────────────── the way on ───────────────

  /** A pair of apricot globes stands at every way on. Side ways get one cold one. */
  private ways(): void {
    const { p, kit } = this;
    const post = (x: number, y: number, z: number, color: number, body: number) => {
      const s = this.b.at(x, z);
      s.cyl(0.07, 0.1, 1.05, { at: [x, y, z], base: true, color: body, tile: 'grime', sides: 6 });
      s.box(0.2, 0.06, 0.2, { at: [x, y + 1.06, z], color: body });
      s.ball(0.15, { at: [x, y + 1.2, z], color, glow: 1, seg: 6, tile: 'plain' });
    };
    const body = kit.id === 'heating' ? 0x6c5448 : kit.id === 'roofs' ? 0x5c5c70 : 0x4e5c74;
    for (const l of p.links) {
      if (l.axis === 'z') {
        for (const x of [l.x0 + 0.02, l.x1 - 0.02]) post(x, l.ya, l.z1 + 0.05, 0xffd49a, body);
        p.lamps.push({ x: (l.x0 + l.x1) / 2, y: l.ya + 1.7, z: l.z1 - 0.2, r: 6.5, color: kit.way, flicker: 0, halo: 0, cone: 0 });
      } else if (l.x1 - l.x0 > 2) {
        const west = l.from.x0 > l.to.x0;
        const x = west ? l.x1 : l.x0;
        const y = west ? l.yb : l.ya;
        post(x, y, l.z0 + 0.02, 0xdce8f4, body);
        p.lamps.push({ x: x + (west ? -0.4 : 0.4), y: y + 1.6, z: (l.z0 + l.z1) / 2, r: 5.5, color: kit.aside, flicker: 0, halo: 0, cone: 0 });
      }
    }
  }
}
