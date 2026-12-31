import { CLOSE, closes, FORK_RUN, GORE, halfWidth, JOIN_RUN, LANE, ONE_WAY, type Leg } from '../../core/leg';
import { clamp, lerp } from '../../core/rng';

/** What's painted along a strip of tarmac. Stored in aInfo.x (times 16 / 255) and drawn by paint/surfaces/road.ts. */
export const LINE = { NONE: 0, EDGE: 1, LANE: 2, ORANGE: 3, SHORT: 4, CENTRE: 5, ISLAND: 6, CLOSED: 7, SIDE: 8 } as const;
/** A strip of tarmac from d0 to d1 with one painted line at d. */
export interface Strip { d0: number; d1: number; d: number; t: number }

const EDGE = 0.15;
/** Metres before the split where the painted island opens. */
export const ISLAND_RUN = 150;
/** Metres of solid orange where a two-way road meets its one-way stretch, so you see it turn to white dashes. */
const WARN = 220;
/** The dashes between your two lanes stop half way along the closing one. */
const DASHES = (CLOSE.from + CLOSE.to) / 2;

/**
 * How the tarmac at s divides into strips, left to right. `at` is a point inside the stretch being laid (both its ends must get the same layout),
 * `half` the half width at s.
 */
export function strips(leg: Leg, s: number, half: number, at: number, curvy: boolean): Strip[] {
  const n = leg.spec.lanes, L = leg.length, w = (n * LANE) / 2, lines: { d: number; t: number }[] = [];
  const inside = leg.inTunnel(at), oneWay = (leg.next.length > 1 && at > L - ONE_WAY.before) || ((!!leg.twin || closes(leg)) && at < ONE_WAY.after), warn = (leg.next.length > 1 && at > L - ONE_WAY.before - WARN) || ((!!leg.twin || closes(leg)) && at < ONE_WAY.after + WARN), mid = leg.spec.twoWay && !oneWay ? (curvy || inside || warn ? LINE.ORANGE : LINE.CENTRE) : inside ? LINE.ORANGE : LINE.LANE;
  if (leg.next.length > 1 && at >= L - FORK_RUN) {
    const end = leg.at(L).half, k = clamp((half - leg.half) / Math.max(0.01, end - leg.half), 0, 1), isle = at > L - ISLAND_RUN, open = isle ? clamp((s - (L - ISLAND_RUN)) / ISLAND_RUN, 0, 1) : 0;
    const [a, b] = leg.next as [Leg, Leg], mouth = Math.max(halfWidth(a.spec), halfWidth(b.spec));
    const side = (child: Leg): { d: number; t: number }[] => {
      const m = child.spec.lanes, c = mouth + GORE, inner = Math.max(0.001, (c - (m * LANE) / 2 - EDGE) * open), outer = lerp(w + EDGE, c + (m * LANE) / 2 + EDGE, k);
      const out = [{ d: outer, t: LINE.EDGE as number }];
      for (let j = m - 1; j > 0; j--) {
        const goal = c + (j - m / 2) * LANE, was = w - (m - j) * LANE;
        // A line the road already had moves over; a new one starts part way between its neighbours.
        if (was > 0.1) out.push({ d: lerp(was, goal, k), t: at > L - 170 ? LINE.SHORT : mid });
        else out.push({ d: lerp(inner + ((outer - inner) * j) / m, goal, k * k), t: isle ? LINE.SHORT : LINE.NONE });
      }
      out.push({ d: inner, t: isle ? LINE.EDGE : n % 2 ? LINE.NONE : mid });
      return out;
    };
    for (const l of side(a)) lines.push({ d: -l.d, t: l.t });
    lines.push({ d: 0, t: isle ? LINE.ISLAND : LINE.NONE });
    lines.push(...side(b).reverse());
  } else if (closes(leg) && at < ONE_WAY.after) {
    // The lane on the right gives way to a wedge of hatching on red tarmac; yours runs on along the left without a break.
    const from = leg.from!, was = leg.twin ? w : (from.spec.lanes * LANE) / 2, k = clamp((half - leg.half) / (leg.at(0).half - leg.half || 1), 0, 1), edge = lerp(w, was, k) + EDGE, mine = lerp(0, LANE - was, k);
    lines.push({ d: -edge, t: LINE.EDGE });
    if (at < CLOSE.to) {
      if (at < DASHES) lines.push({ d: mine, t: LINE.SHORT });
      if (at > CLOSE.from) lines.push({ d: lerp(edge, 0, clamp((s - CLOSE.from) / (CLOSE.to - CLOSE.from), 0, 1)), t: LINE.SIDE }, { d: edge, t: LINE.CLOSED });
    } else lines.push({ d: 0, t: LINE.ORANGE }, { d: edge, t: LINE.CLOSED });
    lines.push({ d: edge, t: LINE.EDGE });
  } else {
    const from = leg.from, was = from && !leg.offset && at < JOIN_RUN ? (from.spec.lanes * LANE) / 2 : w, same = was === w;
    const edge = lerp(w, was, same ? 0 : clamp((half - leg.half) / (leg.at(0).half - leg.half || 1), 0, 1)) + EDGE;
    lines.push({ d: -edge, t: LINE.EDGE });
    for (let i = 1; i < n; i++) lines.push({ d: (i - n / 2) * LANE, t: same || at > JOIN_RUN * 0.6 ? mid : LINE.NONE });
    lines.push({ d: edge, t: LINE.EDGE });
  }
  const out: Strip[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!, a = lines[i - 1], b = lines[i + 1], isle = (x?: { t: number }): boolean => x?.t === LINE.ISLAND || x?.t === LINE.CLOSED;
    const d0 = !a ? -half : isle(a) ? l.d : isle(l) ? a.d : (a.d + l.d) / 2, d1 = !b ? half : isle(b) ? l.d : isle(l) ? b.d : (b.d + l.d) / 2;
    out.push({ d0, d1, d: l.d, t: l.t });
  }
  return out;
}
/** Places along the leg where the layout may change, so a cross-section has to fall there. */
export function breaks(leg: Leg): number[] {
  const L = leg.length, out = [JOIN_RUN * 0.6, JOIN_RUN];
  if (leg.next.length > 1) out.push(L - ONE_WAY.before - WARN, L - ONE_WAY.before, L - FORK_RUN, L - 170, L - ISLAND_RUN);
  if (leg.twin || closes(leg)) out.push(ONE_WAY.after, ONE_WAY.after + WARN);
  if (closes(leg)) out.push(CLOSE.from, DASHES, CLOSE.to);
  for (const [a, b] of leg.spec.tunnels) out.push(a, b);
  return out;
}
