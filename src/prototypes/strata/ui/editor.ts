// Every change a person can make, as an edit to the recipe, with undo. Nothing here knows about the screen.
import { BIOME } from '../engine/biomes.ts';
import { PIECE, PIECES } from '../engine/pieces.ts';
import { PLANT, PLANTS } from '../engine/plants.ts';
import type { Item } from '../engine/plan.ts';
import { hash, unit } from '../engine/rng.ts';
import { STRUNG } from '../engine/pack.ts';
import { CELL as C, GH, GW, MATERIALS, WH, WW, cloneRecipe, growAt, type BiomeId, type Material, type Mood, type Placed, type Recipe, type Strung } from '../engine/world.ts';

export interface Cell {
  band: number;
  x: number;
  y: number;
}
const DEPTH = 100; // undo steps

export class Editor {
  r!: Recipe;
  private back: Recipe[] = [];
  private ahead: Recipe[] = [];
  private open: Recipe | null = null;
  onChange: () => void = () => {};
  onHistory: () => void = () => {};

  get canUndo() {
    return this.back.length > 0;
  }
  get canRedo() {
    return this.ahead.length > 0;
  }

  /** Start with a scene. Clears history. */
  load(r: Recipe): void {
    this.r = r;
    this.back = [];
    this.ahead = [];
    this.open = null;
    this.onHistory();
  }
  /** Swap the whole scene for another, as one undoable step. */
  replace(r: Recipe): void {
    this.begin();
    this.r = r;
    this.commit();
  }

  /** Everything between begin and commit is one undo step. */
  begin(): void {
    if (this.open) return;
    this.open = this.r;
    this.r = cloneRecipe(this.r);
  }
  commit(): void {
    if (!this.open) return;
    this.back.push(this.open);
    if (this.back.length > DEPTH) this.back.shift();
    this.ahead = [];
    this.open = null;
    this.onHistory();
    this.onChange();
  }
  /** Throw away a stroke that turned out to be a pinch. */
  cancel(): void {
    if (!this.open) return;
    this.r = this.open;
    this.open = null;
    this.onChange();
  }
  undo(): boolean {
    this.commit();
    const r = this.back.pop();
    if (!r) return false;
    this.ahead.push(this.r);
    this.r = r;
    this.onHistory();
    this.onChange();
    return true;
  }
  redo(): boolean {
    const r = this.ahead.pop();
    if (!r) return false;
    this.back.push(this.r);
    this.r = r;
    this.onHistory();
    this.onChange();
    return true;
  }

  // ---- Shapes

  /** Fill cells with a material. Returns the cells that changed. */
  build(band: number, cells: readonly Cell[], m: Material): Cell[] {
    const g = this.r.mass[band];
    const v = MATERIALS.indexOf(m) + 1;
    return cells.filter((c) => {
      const i = c.y * GW + c.x;
      if (g[i] === v) return false;
      g[i] = v;
      return true;
    });
  }

  /** Remove everything in these cells: mass, parts of pieces, and generated things standing there. */
  carve(band: number, cells: readonly Cell[], items: readonly Item[]): Cell[] {
    const { r } = this;
    const g = r.mass[band];
    const cut = r.cut[band];
    const hits = new Set<number>();
    for (const c of cells) {
      const i = c.y * GW + c.x;
      g[i] = 0;
      cut[i] = r.next;
      hits.add(i);
    }
    const x0 = Math.min(...cells.map((c) => c.x)) * C;
    const x1 = Math.max(...cells.map((c) => c.x)) * C + C;
    const y0 = Math.min(...cells.map((c) => c.y)) * C;
    const y1 = Math.max(...cells.map((c) => c.y)) * C + C;
    for (const it of items) {
      if (it.strung) {
        // Cutting through a chain or a vine takes it down.
        const s = it.strung;
        if (Math.floor(s.z0 / 10) !== band && Math.floor(s.z1 / 10) !== band) continue;
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const x = s.x0 + (s.x1 - s.x0) * u;
          const y = s.y0 + (s.y1 - s.y0) * u + (s.sag > 0 ? s.sag * 4 * u * (1 - u) : 0);
          const top = s.sag <= 0 && k === 0 ? 4 : 0;
          if (hits.has(Math.floor((y + top) / C) * GW + Math.floor(x / C))) {
            this.drop(it.id, it.mine);
            break;
          }
        }
        continue;
      }
      if (it.mine && !it.plant) continue; // owned pieces get a hole instead
      const p = it.piece ?? it.plant;
      if (!p || p.band !== band) continue;
      const h = it.hit;
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      if (cx > x0 && cx < x1 && cy > y0 && cy < y1) this.drop(it.id, it.mine);
    }
    r.next = Math.min(60000, r.next + 1);
    // An owned piece with almost nothing left is gone.
    r.pieces = r.pieces.filter((p) => {
      if (PLANT.has(p.kind) || p.band !== band) return true;
      let left = 0;
      for (let j = 0; j < p.h; j++)
        for (let i = 0; i < p.w; i++) {
          const q = Math.floor(p.y / C + j) * GW + Math.floor(p.x / C + i);
          if (!(cut[q] > p.id)) left++;
        }
      return left > p.w * p.h * 0.08;
    });
    return [...cells];
  }

  /** Paint density up or down. */
  grow(band: number, kind: number, cells: readonly Cell[], by: number): void {
    const g = growAt(this.r, kind, band);
    for (const c of cells) {
      const i = c.y * GW + c.x;
      g[i] = Math.max(-15, Math.min(15, g[i] + by));
    }
  }

  // ---- Things

  place(kind: string, band: number, x: number, y: number): Placed {
    const { r } = this;
    const def = PIECE.get(kind);
    const v = hash(r.next, Math.round(x), Math.round(y), 31);
    const [w, h] = def ? def.size : [0, 0];
    const p: Placed = def
      ? { id: r.next++, kind, band, x: x - (w * C) / 2, y: y - (h * C) / 2, w, h, v }
      : { id: r.next++, kind, band, x, y, w: PLANT.get(kind)!.w * 1.2, h: PLANT.get(kind)!.h * 1.2, v };
    this.settle(p);
    r.pieces.push(p);
    return p;
  }

  /** Nudge a piece to where it would naturally sit: on the ground, under a ledge, against a wall. */
  settle(p: Placed): void {
    const { r } = this;
    const g = r.mass[p.band];
    const solid = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < GW && cy < GH && g[cy * GW + cx] > 0;
    const def = PIECE.get(p.kind);
    if (!def) {
      const cx = Math.floor(p.x / C);
      for (const d of [0, 1, -1, 2, -2, 3, 4, 5]) {
        const cy = Math.floor(p.y / C) + d;
        if (solid(cx, cy) && !solid(cx, cy - 1)) {
          p.y = cy * C;
          return;
        }
      }
      return;
    }
    p.x = Math.round(p.x / (C / 2)) * (C / 2);
    p.y = Math.round(p.y / (C / 2)) * (C / 2);
    const x0 = Math.floor(p.x / C);
    const x1 = Math.ceil(p.x / C + p.w);
    const any = (cy: number) => {
      for (let x = x0; x < x1; x++) if (solid(x, cy)) return true;
      return false;
    };
    if (def.anchor === 'floor') {
      const base = Math.round(p.y / C + p.h);
      for (const d of [0, 1, -1, 2, 3, -2, 4, 5, 6]) if (any(base + d) && !any(base + d - 1)) {
        p.y = (base + d - p.h) * C;
        return;
      }
    } else if (def.anchor === 'hang') {
      const top = Math.round(p.y / C);
      for (const d of [0, -1, 1, -2, -3, 2]) if (any(top + d - 1) && !any(top + d)) {
        p.y = (top + d) * C;
        return;
      }
    }
  }

  string(kind: string, band: number, x0: number, y0: number, x1: number, y1: number): Strung {
    const { r } = this;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const free = len < 14;
    const z = band * 10 + 4;
    const v = hash(r.next, Math.round(x0), Math.round(y0), 33);
    const s: Strung = free
      ? { id: r.next++, kind, x0, y0, z0: z, x1: x0, y1: y0 + 46 + unit(v) * 50, z1: z, sag: -1, v }
      : { id: r.next++, kind, x0, y0, z0: z, x1, y1, z1: z, sag: Math.min(90, Math.abs(x1 - x0) * 0.24 + 4), v };
    if (free) {
      // Hang it from the ledge just above, if there is one.
      const cx = Math.floor(x0 / C);
      for (let cy = Math.floor(y0 / C), k = 0; cy >= 0 && k < 5; cy--, k++) if (r.mass[band][cy * GW + cx]) {
        const top = (cy + 1) * C - 1;
        s.y1 += top - s.y0;
        s.y0 = top;
        break;
      }
      s.y1 = Math.min(WH - 4, s.y1);
    }
    r.strung.push(s);
    return s;
  }

  private drop(id: number, mine: boolean): void {
    const { r } = this;
    if (mine) {
      r.pieces = r.pieces.filter((p) => p.id !== id);
      r.strung = r.strung.filter((s) => s.id !== id);
    } else if (!r.gone.includes(id)) r.gone.push(id);
  }

  remove(it: Item): void {
    this.begin();
    this.drop(it.id, it.mine);
    this.commit();
  }

  /** Make a generated thing yours. It stays exactly as it is, whatever is rerolled around it. */
  keep(it: Item): number {
    if (it.mine) return it.id;
    const { r } = this;
    const id = r.next++;
    if (!r.gone.includes(it.id)) r.gone.push(it.id);
    if (it.strung) r.strung.push({ ...it.strung, id });
    else r.pieces.push({ ...(it.piece ?? it.plant)!, id, grown: true });
    return id;
  }

  /** Another thing of the same sort in the same place. Returns the id of the new one. */
  swap(it: Item): number {
    this.begin();
    const { r } = this;
    const id = this.keep(it);
    const s = r.strung.find((q) => q.id === id);
    const p = r.pieces.find((q) => q.id === id);
    if (s) {
      const list = STRUNG.filter((k) => (s.sag < 0 ? k !== 'wire' : k !== 'cord'));
      s.kind = list[(list.indexOf(s.kind as never) + 1) % list.length];
      s.v = hash(s.v, 3);
    } else if (p) {
      const plant = PLANT.has(p.kind);
      p.v = hash(p.v, 5);
      const def = PIECE.get(p.kind);
      const list = plant ? PLANTS.map((q) => q.id) : PIECES.filter((q) => q.anchor === def!.anchor && q.id !== 'post').map((q) => q.id);
      if (plant) {
        const next = PLANT.get(list[(list.indexOf(p.kind) + 1) % list.length])!;
        const k = p.h / PLANT.get(p.kind)!.h;
        p.kind = next.id;
        p.w = next.w * k;
        p.h = next.h * k;
      } else {
        const next = PIECE.get(list[(list.indexOf(p.kind) + 1) % list.length])!;
        const cx = p.x + (p.w * C) / 2;
        const base = p.y + p.h * C;
        const mid = p.y + (p.h * C) / 2;
        const top = p.y;
        // Keep roughly the same presence, not the same box.
        const k = Math.max(0.6, Math.min(1.5, Math.sqrt((p.w * p.h) / (next.size[0] * next.size[1]))));
        p.kind = next.id;
        p.w = Math.max(1, Math.round(next.size[0] * k));
        p.h = Math.max(1, Math.round(next.size[1] * k));
        p.x = cx - (p.w * C) / 2;
        p.y = next.anchor === 'floor' ? base - p.h * C : next.anchor === 'hang' ? top : mid - (p.h * C) / 2;
      }
    }
    this.commit();
    return id;
  }

  scale(id: number, k: number): void {
    const p = this.r.pieces.find((q) => q.id === id);
    if (!p) return;
    const plant = PLANT.has(p.kind);
    const w = plant ? Math.max(6, Math.min(80, p.w * k)) : Math.max(1, Math.min(36, k > 1 ? Math.max(p.w + 1, Math.round(p.w * k)) : Math.min(p.w - 1, Math.round(p.w * k))));
    const h = plant ? Math.max(6, Math.min(80, p.h * k)) : Math.max(1, Math.min(36, Math.round((p.h * w) / p.w)));
    this.begin();
    const q = this.r.pieces.find((o) => o.id === id)!;
    if (!plant) {
      const a = PIECE.get(q.kind)!.anchor;
      q.x += ((q.w - w) * C) / 2;
      q.y += a === 'hang' ? 0 : a === 'floor' ? (q.h - h) * C : ((q.h - h) * C) / 2;
    }
    q.w = w;
    q.h = h;
    this.commit();
  }

  // ---- Dressing and mood

  /** Reroll the dressing. Shapes, and anything placed or kept, stay put. */
  again(where: 'all' | number | { x: number; y: number; r: number }): void {
    this.begin();
    const { r } = this;
    if (where === 'all') r.dress++;
    else if (typeof where === 'number') {
      const g = r.reroll[where];
      for (let i = 0; i < g.length; i++) g[i] = (g[i] + 1) & 255;
    } else
      for (const g of r.reroll)
        for (let y = Math.max(0, where.y - where.r); y <= Math.min(GH - 1, where.y + where.r); y++)
          for (let x = Math.max(0, where.x - where.r); x <= Math.min(GW - 1, where.x + where.r); x++)
            if ((x - where.x) ** 2 + (y - where.y) ** 2 <= where.r ** 2 + 1) g[y * GW + x] = (g[y * GW + x] + 1) & 255;
    this.commit();
  }

  mood(m: Partial<Mood>): void {
    this.r.mood = { ...this.r.mood, ...m };
  }

  /** Dress the same shapes as another place. */
  biome(b: BiomeId): void {
    this.begin();
    const { mood } = this.r;
    this.r.biome = b;
    this.r.mood = { ...BIOME[b].mood, time: mood.time, water: mood.water, sunX: mood.sunX, sunY: mood.sunY, weather: mood.weather };
    this.commit();
  }
}

/** Cells under a round brush. A ragged one drops some of its rim. */
export function brush(cx: number, cy: number, size: number, ragged = false): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const o = Math.floor(size / 2);
  const mid = (size - 1) / 2;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = cx - o + i;
      const y = cy - o + j;
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      const d = Math.hypot(i - mid, j - mid);
      if (size > 3 && d > size / 2 + 0.1) continue;
      if (ragged && d > size / 2 - 1.1 && unit(x, y, 811) < 0.5) continue;
      out.push({ x, y });
    }
  return out;
}

/** What a single tap builds: a small slab with a step in it, never the same twice. */
export function chunk(cx: number, cy: number, size: number, v: number): { x: number; y: number }[] {
  const w = size + 1 + (v % 3);
  const h = Math.max(1, size - 1 + ((v >>> 3) % 2));
  const out: { x: number; y: number }[] = [];
  const add = (x0: number, y0: number, ww: number, hh: number) => {
    for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) if (x >= 0 && y >= 0 && x < GW && y < GH) out.push({ x, y });
  };
  const x0 = cx - Math.floor(w / 2);
  const y0 = cy - Math.floor(h / 2);
  add(x0, y0, w, h);
  if (size > 2) add(x0 + (v & 1 ? w - Math.ceil(w / 2) : 0), y0 - 1, Math.ceil(w / 2), 1);
  add(x0 + 1 + (v % 2), y0 + h, Math.max(1, w - 3), 1);
  return out;
}

export const inWorld = (x: number, y: number) => x >= 0 && y >= 0 && x < WW && y < WH;
