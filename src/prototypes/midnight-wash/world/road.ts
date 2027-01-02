import type { Mesher } from '../paint/mesher';
import { K } from '../paint/mesher';
import type { ChunkCtx } from './chunk';
import { deck, edge, PAINT, tarmacAt } from './road/edges';
import { join, nose, wedge } from './road/fork';
import { furniture } from './road/gantry';
import { isle } from './road/isle';
import { cut, cuts, patch, post } from './road/kit';
import { lamps } from './road/lamps';
import { changes } from './road/layout';
import { breaks, strips } from './road/lines';
import { ramps } from './road/ramps';
import { bore, mound, portal } from './road/tunnel';
import { guardChanges } from './road/guards';

/** Metres between cross-sections. */
const STEP = { bayshore: 8, inner: 5, touge: 4, coast: 5 } as const;
const STYLE = { bayshore: 0, inner: 0.1, touge: 0.2, coast: 0.3 } as const;
/** How much wider the road is here than the lamps think (Cut.k), for the tarmac's pattern: 128 = not at all. See roadAt() in paint/surfaces/road.ts. */
const wide = (k: number): number => Math.min(255, Math.round(k * 128));

/**
 * Tarmac, barriers, lamps, tunnels, signs, forks: everything the road brings with it, as separate jobs so a slow machine can spread them over frames.
 * The long ones are generators, which stop to rest at every yield. What's inside a tunnel goes to `inside`, which is drawn with tunnel lighting.
 */
export function roadJobs(c: ChunkCtx, inside: Mesher): (() => void | Generator<void, void>)[] {
  const { leg, from, to } = c, place = leg.spec.place, high = place === 'bayshore' || place === 'inner';
  const at = [from, ...[...breaks(leg), ...changes(leg), ...guardChanges(leg)].filter((s) => s > from + 0.5 && s < to - 0.5).sort((a, b) => a - b), to];
  const parts = at.slice(1).flatMap((b, i) => (b - at[i]! > 0.01 ? [{ a: at[i]!, b, mid: (at[i]! + b) / 2, list: cuts(leg, at[i]!, b, STEP[place]) }] : []));
  return [
    function* () {
      for (const p of parts) {
        const m = leg.inTunnel(p.mid) ? inside : c.solid;
        for (let i = 0; i + 1 < p.list.length; i++) {
          if (i % 10 === 9) yield;
          const q = p.list[i]!, r = p.list[i + 1]!, mid = (q.s + r.s) / 2;
          const color = tarmacAt(leg, q.s), next = tarmacAt(leg, r.s);
          const curvy = leg.spec.twoWay && [-45, 0, 45].some((o) => Math.abs(leg.at(mid + o).curv) > 1 / 260);
          const A = strips(leg, q.s, q.half, mid, curvy), B = strips(leg, r.s, r.half, mid, curvy);
          for (let k = 0; k < A.length; k++) {
            const u = A[k]!, v = B[k]!; if (u.d1 - u.d0 < 1e-4 && v.d1 - v.d0 < 1e-4) continue;
            const here = { color, kind: K.ASPHALT, glow: (u.t * 16) / 255, seed: STYLE[place], cell: wide(q.k) }, there = q.k === r.k && color === next ? here : { ...here, color: next, cell: wide(r.k) };
            patch(m.use(here), q, r, u.d0, 0, u.d1, 0, v.d0, 0, v.d1, 0, u.d0 - u.d, u.d1 - u.d, false, v.d0 - v.d, v.d1 - v.d, there, here);
          }
        }
      }
    },
    function* () {
      for (const p of parts) {
        yield; if (leg.inTunnel(p.mid)) { bore(c, inside, p.list); yield; mound(c, p.list); continue; }
        yield* edge(c, p.list, -1); yield; yield* edge(c, p.list, 1); yield; if (high) deck(c, p.list);
      }
      yield; for (const [a, b] of leg.spec.tunnels) { if (a >= from && a < to) portal(c, a, 1); if (b > from && b <= to) portal(c, b, -1); }
    },
    () => lamps(c), () => ramps(c), () => furniture(c), () => isle(c),
    () => {
      if (leg.next.length > 1 && to >= leg.length) nose(c);
      if (from === 0) { if (leg.from) join(c); else for (const side of [-1, 1]) { const q = cut(leg, 0); post(c.solid, q, side * (q.half + 0.4), 0, 0.8, 1.2, 0.6, PAINT.concrete); } }
      wedge(c);
    },
  ];
}
