// The plan: which pieces, hanging things and plants the world adds for itself. It reads only the coarse shapes,
// and every choice depends on cells nearby. Each slot has a fixed id, so "Remove" keeps a slot empty for good.
import { BIOME, pickWeighted } from './biomes.ts';
import type { Ctx } from './context.ts';
import { PIECE, pieceBox } from './pieces.ts';
import { PLANT, plantBox } from './plants.ts';
import { hash, noise, unit } from './rng.ts';
import { CELL as C, GH, GW, WH, growAt, rectHit, type Placed, type Rect, type Strung } from './world.ts';

/** How far, in cells, a rule may look before deciding. */
export const LOOK = 20;

export interface Item {
  id: number;
  mine: boolean; // owned by the person, not the generator
  piece?: Placed;
  plant?: Placed;
  strung?: Strung;
  box: Rect; // everything it can touch, in px
  hit: Rect; // where a tap counts
}

interface Candidate {
  item: Item;
  group: number;
  rank: number;
  cells: Rect; // for overlap, in cells
}

export const strungBox = (s: Strung): Rect => {
  const sag = s.sag + 14;
  const x = Math.min(s.x0, s.x1) - 12;
  const y = Math.min(s.y0, s.y1) - 4;
  return { x, y, w: Math.abs(s.x1 - s.x0) + 24, h: Math.max(s.y0, s.y1) - y + sag };
};

const pieceItem = (id: number, mine: boolean, p: Placed): Item => ({
  id,
  mine,
  piece: p,
  box: pieceBox(p),
  hit: { x: p.x, y: p.y, w: p.w * C, h: p.h * C },
});
const strungItem = (id: number, mine: boolean, s: Strung): Item => ({ id, mine, strung: s, box: strungBox(s), hit: strungBox(s) });

const HUNG = new Set(['chain', 'cord', 'vine', 'cloth', 'wire', 'hose', 'bundle']);

export function plan(c: Ctx): Item[] {
  const { r } = c;
  const bio = BIOME[r.biome];
  const gone = new Set(r.gone);
  const out: Item[] = [];
  const cand: Candidate[] = [];
  const owned: { band: number; cells: Rect; p: Placed }[] = [];

  for (const p of r.pieces) {
    if (PLANT.has(p.kind)) {
      out.push({ id: p.id, mine: true, plant: p, box: plantBox(p), hit: { x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h } });
      continue;
    }
    out.push(pieceItem(p.id, true, p));
    owned.push({ band: p.band, cells: { x: p.x / C, y: p.y / C, w: p.w, h: p.h }, p });
  }
  for (const s of r.strung) out.push(strungItem(s.id, true, s));

  const slot = (rule: number, band: number, cx: number, cy: number) => hash(9001 + rule, band, cx, cy) | 0x80000000;
  const offer = (group: number, item: Item, cells: Rect) => cand.push({ item, group, cells, rank: unit(item.id, group, 3) });

  for (let band = 0; band < 3; band++) {
    const solid = (x: number, y: number) => c.cell(band, x, y) !== 0;
    const face = band === 0 ? 0.55 : 1; // the front stays quiet: it's mostly silhouette
    for (let cy = 0; cy < GH; cy++)
      for (let cx = 0; cx < GW; cx++) {
        const here = solid(cx, cy);

        // Faces: windows, vents and boxes, in clusters, with calm wall between.
        if (here && cx % 2 === 0 && cy % 2 === 0) {
          const d = c.dress(band, cx, cy, 1);
          const busy = noise(cx * 0.13 + band * 9, cy * 0.13, c.seed + 21) > 0.5;
          if (busy && unit(d, 1) < bio.faceRate * face) {
            const kind = pickWeighted(bio.face, unit(d, 2));
            const def = PIECE.get(kind)!;
            let [w, h] = def.size;
            if (kind === 'pipe' && unit(d, 3) < 0.4) [w, h] = [h, Math.min(w, 8)];
            if (kind === 'port' && unit(d, 4) < 0.3) w = h = 3;
            let fits = cx + w <= GW && cy + h <= GH;
            for (let j = 0; fits && j < h; j++)
              for (let i = 0; fits && i < w; i++) {
                const m = c.cell(band, cx + i, cy + j);
                if (!m || m === 5 || m === 6 || m === 8 || m === 7) fits = kind === 'pipe' && m === 7;
              }
            if (fits) offer(0, pieceItem(slot(0, band, cx, cy), false, { id: 0, kind, band, x: cx * C, y: cy * C, w, h, v: d }), { x: cx, y: cy, w, h });
          }
        }

        // Floors: something solid, with room above.
        if (here && cy > 3 && !solid(cx, cy - 1)) {
          const d = c.dress(band, cx, cy, 2);
          if (unit(d, 1) < bio.floorRate) {
            const kind = pickWeighted(bio.floor, unit(d, 2));
            const def = PIECE.get(kind)!;
            const k = 0.7 + unit(d, 3) * 0.6;
            const w = Math.max(2, Math.round(def.size[0] * (kind === 'mast' ? 1 : k)));
            const h = Math.max(2, Math.round(def.size[1] * k));
            let fits = cx + w <= GW && cy - h >= 0;
            for (let i = 0; fits && i < w; i++) {
              fits = solid(cx + i, cy);
              for (let j = 1; fits && j <= h; j++) fits = !solid(cx + i, cy - j);
            }
            if (fits) offer(1, pieceItem(slot(1, band, cx, cy), false, { id: 0, kind, band, x: cx * C, y: (cy - h) * C, w, h, v: d }), { x: cx, y: cy - h, w, h });
          }
          // Plants take what's left.
          const g = c.growth(0, band, cx * C + 5, cy * C - 2);
          const q = c.dress(band, cx, cy, 3);
          const by = growAt(r, 0, band)[cy * GW + cx] / 15;
          if (unit(q, 1) < bio.plantRate * (0.1 + g * 1.5) * (1 + Math.min(0, by)) + Math.max(0, by) * 0.45 && !solid(cx, cy - 2)) {
            const kind = pickWeighted(bio.plants, unit(q, 2));
            const def = PLANT.get(kind)!;
            const s = 0.7 + unit(q, 3) * 0.5 + g * 0.5;
            const p: Placed = { id: 0, kind, band, x: cx * C + 5, y: cy * C, w: def.w * s, h: def.h * s, v: q };
            const id = slot(2, band, cx, cy);
            offer(2, { id, mine: false, plant: p, box: plantBox(p), hit: { x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h } }, { x: cx, y: cy - 1, w: 1, h: 1 });
          }
        }

        // Overhangs: solid with a drop below.
        if (here && cy < GH - 5 && !solid(cx, cy + 1)) {
          let drop = 1;
          while (drop < LOOK && cy + drop < GH && !solid(cx, cy + drop)) drop++;
          const d = c.dress(band, cx, cy, 4);
          const g = c.growth(1, band, cx * C + 5, cy * C + 12);
          const by = growAt(r, 1, band)[cy * GW + cx] / 15;
          if (drop >= 4 && unit(d, 1) < bio.hangRate * (0.5 + g * 1.6) * (1 + Math.min(0, by)) + Math.max(0, by) * 0.5) {
            const kind = unit(d, 7) < by ? 'vine' : pickWeighted(bio.hang, unit(d, 2));
            if (HUNG.has(kind)) {
              const len = Math.min(drop * C - 14, 16 + unit(d, 3) * unit(d, 4) * 130 + g * 30);
              const x = cx * C + 2 + (d % 6);
              const z = band * 10 + 2 + ((d >>> 4) % 6);
              const s: Strung = { id: 0, kind, x0: x, y0: (cy + 1) * C - 1, z0: z, x1: x, y1: (cy + 1) * C + len, z1: z, sag: -1, v: d };
              offer(3, strungItem(slot(3, band, cx, cy), false, s), { x: cx, y: cy + 1, w: 1, h: 2 });
            }
          }
        }

        // Gaps: mass, then air, then mass again on roughly the same level.
        if (here && cx < GW - 6 && !solid(cx + 1, cy)) {
          const d = c.dress(band, cx, cy, 5);
          if (unit(d, 1) < bio.gapRate) {
            const kind = pickWeighted(bio.gap, unit(d, 2));
            const rigid = kind === 'truss' || kind === 'beam';
            const dy = rigid ? 0 : Math.round((unit(d, 3) - 0.5) * 9);
            const far = !rigid && band < 2 && unit(d, 4) < 0.35 ? band + 1 : band; // some cables cross between planes
            let n = 1;
            const ty = Math.max(0, Math.min(GH - 1, cy + dy));
            while (n < LOOK && cx + n < GW && !c.cell(far, cx + n, ty)) n++;
            if (n >= 5 && n < LOOK && cx + n < GW) {
              const id = slot(4, band, cx, cy);
              if (rigid) {
                let clear = true;
                for (let i = 1; clear && i < n; i++) clear = !solid(cx + i, cy) && !solid(cx + i, cy + 1);
                if (clear && n < 16) offer(4, pieceItem(id, false, { id: 0, kind, band, x: cx * C + 4, y: cy * C, w: n + 0.6, h: 2, v: d }), { x: cx, y: cy - 1, w: n, h: 4 });
              } else {
                const span = n * C;
                const s: Strung = {
                  id: 0, kind, v: d,
                  x0: (cx + 1) * C - 3, y0: cy * C + 5, z0: band * 10 + 3 + (d % 4),
                  x1: (cx + n) * C + 4, y1: ty * C + 5, z1: far * 10 + 3 + ((d >>> 3) % 4),
                  sag: span * (0.1 + unit(d, 6) * 0.34),
                };
                offer(5, strungItem(id, false, s), { x: cx, y: cy, w: 2, h: 1 });
              }
            }
          }
        }

        // Bare walls beside open air sometimes get a balcony or a sign.
        if (here && cy > 4 && cy < GH - 5 && band < 2) {
          for (const s of [-1, 1]) {
            if (solid(cx + s, cy)) continue;
            const d = c.dress(band, cx, cy, 6 + s);
            if (unit(d, 1) > 0.016) continue;
            const kind = unit(d, 2) < 0.65 ? 'balcony' : 'sign';
            const def = PIECE.get(kind)!;
            const [w, h] = kind === 'balcony' ? [3 + (d % 4), 3] : def.size;
            let fits = true;
            for (let j = -1; fits && j < h; j++) {
              fits = kind === 'balcony' || solid(cx, cy + j);
              for (let i = 1; fits && i <= w + 1; i++) fits = !solid(cx + s * i, cy + j);
            }
            const x = s > 0 ? cx + 1 : cx - w;
            if (fits && x >= 0 && x + w <= GW) offer(1, pieceItem(slot(6 + s, band, cx, cy), false, { id: 0, kind, band, x: x * C, y: cy * C, w, h, v: d }), { x, y: cy, w, h });
          }
        }
      }
  }

  // A kept thing still standing where it grew settled its place with the neighbours already, so it pushes nobody out.
  const spot = (p: Placed) => [p.kind, p.band, Math.round(p.x), Math.round(p.y), p.w, p.h, p.v].join();
  const settled = new Set(cand.filter((a) => a.item.piece && gone.has(a.item.id)).map((a) => spot(a.item.piece!)));
  const inWay = owned.filter((o) => !o.p.grown || !settled.has(spot(o.p)));

  // Where candidates collide, the highest rank wins. Comparing with every neighbour, accepted or not, keeps it local.
  for (const a of cand) {
    if (gone.has(a.item.id)) continue;
    const band = a.item.piece?.band ?? a.item.plant?.band ?? Math.floor((a.item.strung?.z0 ?? 0) / 10);
    let ok = true;
    if (a.group < 3 || a.group === 4) for (const o of inWay) if (o.band === band && rectHit(o.cells, a.cells)) { ok = false; break; }
    if (ok)
      for (const b of cand) {
        if (b === a || b.group !== a.group || b.rank <= a.rank) continue;
        const bb = b.item.piece?.band ?? b.item.plant?.band ?? Math.floor((b.item.strung?.z0 ?? 0) / 10);
        if (bb === band && rectHit(b.cells, a.cells)) { ok = false; break; }
      }
    if (ok) out.push(a.item);
  }

  supports(c, r.pieces, r.strung, gone, slot, out);
  // Things overlap at the edges. What grew is drawn in order of place, not of owner, so keeping it moves nothing;
  // what was put there by hand comes after, newest last.
  const grew = (i: Item) => !i.strung && (!!i.plant || !i.mine || !!i.piece!.grown);
  const at = (i: Item) => (i.piece ?? i.plant)!;
  const order = (i: Item, j: Item) => at(i).y - at(j).y || at(i).x - at(j).x || at(i).v - at(j).v || at(i).w - at(j).w || (at(i).kind < at(j).kind ? -1 : 1);
  return [...out.filter(grew).sort(order), ...out.filter((i) => !grew(i))];
}

/** Nothing floats. Loose masses and pieces get chains up or posts down, whichever is shorter. */
function supports(c: Ctx, pieces: Placed[], strung: Strung[], gone: Set<number>, slot: (rule: number, band: number, x: number, y: number) => number, out: Item[]) {
  const hold = (band: number, x0: number, x1: number, top: number, bottom: number, way: 'up' | 'down' | 'any') => {
    const solid = (x: number, y: number) => c.cell(band, x, y) !== 0;
    const inset = Math.min(2, Math.floor((x1 - x0) / 4));
    const cols = x1 - x0 < 3 ? [Math.floor((x0 + x1) / 2)] : [x0 + inset, x1 - 1 - inset];
    for (const cx of cols) {
      let up = top - 1;
      while (up >= 0 && !solid(cx, up)) up--;
      let dn = bottom;
      while (dn < GH && !solid(cx, dn)) dn++;
      const goUp = way === 'up' || (way === 'any' && top - up <= dn - bottom);
      const id = slot(20 + (goUp ? 1 : 0), band, cx, goUp ? top : bottom);
      if (gone.has(id)) continue;
      const v = c.dress(band, cx, goUp ? top : bottom, 20);
      if (goUp) out.push(strungItem(id, false, { id: 0, kind: x1 - x0 > 7 ? 'chain' : 'bundle', x0: cx * C + 5, y0: (up + 1) * C - 2, z0: band * 10 + 5, x1: cx * C + 5, y1: top * C + 3, z1: band * 10 + 5, sag: 0, v }));
      else if (dn > bottom) out.push(pieceItem(id, false, { id: 0, kind: 'post', band, x: cx * C - (x1 - x0 > 9 ? 5 : 0), y: bottom * C, w: x1 - x0 > 9 ? 2 : 1, h: dn - bottom, v }));
    }
  };

  for (let band = 0; band < 3; band++) {
    const seen = new Uint8Array(GW * GH);
    const stack: number[] = [];
    for (let i0 = 0; i0 < GW * GH; i0++) {
      if (seen[i0] || !c.cell(band, i0 % GW, (i0 / GW) | 0)) continue;
      let x0 = GW, x1 = 0, y0 = GH, y1 = 0, edge = false;
      const cells: number[] = [];
      stack.push(i0);
      seen[i0] = 1;
      while (stack.length) {
        const i = stack.pop()!;
        const x = i % GW;
        const y = (i / GW) | 0;
        cells.push(i);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
        if (x === 0 || y === 0 || x === GW - 1 || y === GH - 1) edge = true;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const n = ny * GW + nx;
          if (!seen[n] && c.cell(band, nx, ny)) { seen[n] = 1; stack.push(n); }
        }
      }
      if (edge) continue;
      // Hang from the topmost row, stand from the lowest one.
      const topRow = cells.filter((i) => ((i / GW) | 0) === y0).map((i) => i % GW);
      const lowRow = cells.filter((i) => ((i / GW) | 0) === y1 - 1).map((i) => i % GW);
      const up = [Math.min(...topRow), Math.max(...topRow) + 1];
      const lo = [Math.min(...lowRow), Math.max(...lowRow) + 1];
      const goUp = (() => {
        const mid = (up[0] + up[1]) >>> 1;
        let a = y0 - 1;
        while (a >= 0 && !c.cell(band, mid, a)) a--;
        const m2 = (lo[0] + lo[1]) >>> 1;
        let b = y1;
        while (b < GH && !c.cell(band, m2, b)) b++;
        return y0 - a <= b - y1;
      })();
      if (goUp) hold(band, up[0], up[1], y0, y1, 'up');
      else hold(band, lo[0], lo[1], y0, y1, 'down');
    }
  }

  // A cable tied to nothing gets something to be tied to. Any piece will hold one, whoever put it there; plants won't.
  const firm = out.flatMap((i) => (i.piece && i.piece.kind !== 'post' ? [i.piece] : []));
  for (const s of strung) {
    const ends = s.sag < 0 ? [[s.x0, s.y0, s.z0]] : [[s.x0, s.y0, s.z0], [s.x1, s.y1, s.z1]];
    for (const [x, y, z] of ends) {
      const band = Math.max(0, Math.min(2, Math.floor(z / 10)));
      const cx = Math.floor(x / C);
      const cy = Math.floor(y / C);
      if (cx <= 0 || cx >= GW - 1 || cy <= 0) continue;
      let held = false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) held ||= c.cell(band, cx + i, cy + j) !== 0;
      for (const p of firm) held ||= p.band === band && x > p.x - 8 && x < p.x + p.w * C + 8 && y > p.y - 8 && y < p.y + p.h * C + 8;
      if (!held) hold(band, cx, cx + 1, cy, cy, s.sag < 0 ? 'up' : 'any');
    }
  }

  for (const p of pieces) {
    const def = PIECE.get(p.kind);
    if (!def || def.anchor === 'face') continue;
    const x0 = Math.floor(p.x / C);
    const x1 = Math.ceil((p.x + p.w * C) / C);
    const y0 = Math.floor(p.y / C);
    const y1 = Math.ceil((p.y + p.h * C) / C);
    const any = (xs: number, xe: number, ys: number, ye: number) => {
      for (let y = ys; y < ye; y++) for (let x = xs; x < xe; x++) if (c.cell(p.band, x, y)) return true;
      return false;
    };
    if (def.anchor === 'floor') {
      if (y1 < GH && !any(x0, x1, y1 - 1, y1 + 1)) hold(p.band, x0, x1, y0, y1, 'down');
    } else if (def.anchor === 'hang') {
      if (y0 > 0 && !any(x0, x1, y0 - 1, y0 + 1)) hold(p.band, x0, x1, y0, y1, 'up');
    } else if (!any(x0 - 1, x1 + 1, y0 - 1, y1 + 1) && x0 > 0 && x1 < GW && p.y + p.h * C < WH) {
      hold(p.band, x0, x1, y0, y1, 'any');
    }
  }
}
