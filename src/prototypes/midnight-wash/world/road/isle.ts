import { CLOSE, closes, LANE, ONE_WAY, type Leg } from '../../core/leg';
import { K, type Brush } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { signs } from '../signs';
import { board, cut, decal, put, tube } from './kit';

const POST: Brush = { color: [0.5, 0.54, 0.58], kind: K.STEEL };

/**
 * Off a fork onto a two-way road, read from left to right at 200 km/h: your lane goes on, the other one closes behind soft posts, an island with a lit
 * arrow stands where it was, and only behind that, in plain sight on the far side, does the oncoming lane begin. The posts and the arrow go flying when
 * they're hit, so they aren't part of the road: loose.ts.
 */
export function isle(c: ChunkCtx): void {
  const { leg, from, to, solid: m, glows } = c; if (!closes(leg) || from > ONE_WAY.after + 120) return;
  const S = signs(), w = (leg.spec.lanes * LANE) / 2, here = (s: number): boolean => s >= from && s < to && !leg.inTunnel(s), lit = (glow: number): Brush => ({ color: [1, 1, 1], kind: K.SIGN, glow });

  // Arrows: straight on in yours, and in the other one bending your way three times.
  m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL });
  for (const s of [44, 92, 140, 214]) if (here(s)) decal(m, leg, s, 5.4, -w / 2, 1.5, S.uv('paint:ahead'));
  for (const s of [30, 62, 94]) if (here(s)) decal(m, leg, s, 5.4, w / 2, 1.75, S.uv('paint:left'));
  // Past the island, the first arrows of the other side point at you.
  for (const s of [ONE_WAY.after + 60, ONE_WAY.after + 110]) if (here(s)) { const [u0, v0, u1, v1] = S.uv('paint:ahead'); m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL }); decal(m, leg, s, 5.4, w / 2, 1.5, [u1, v1, u0, v0]); }

  // Where the first car of the other side waits for the road to widen.
  if (here(ONE_WAY.after + 24)) { const p = cut(leg, ONE_WAY.after + 24), q = cut(leg, ONE_WAY.after + 24.5); m.use({ color: [0.8, 0.8, 0.77], kind: K.MARKING }); m.quad(put(p, 0.35, 0.025), put(p, w - 0.1, 0.025), put(q, w - 0.1, 0.025), put(q, 0.35, 0.025), { roads: [[p.s, 0.35, 0], [p.s, w, 0], [q.s, w, 0], [q.s, 0.35, 0]] }); }
  // The sign that says so, twice: where the lane starts to close, on your side, and across the road from the island.
  for (const [s, side] of [[CLOSE.from - 22, -1], [CLOSE.from + 46, 1], [CLOSE.to + 34, -1]] as const) if (here(s)) {
    const q = cut(leg, s), W = 1.5, T = 1.9, d = side * (q.half + 0.42 + W / 2), low = 2.0;
    for (const o of [-0.45, 0.45]) tube(m, q, [[d + o, -0.6, 0.08], [d + o, low + T, 0.08]], 0.05, 0.05, POST, 5);
    m.use(lit(0.55)); board(m, q, d - W / 2, low, d + W / 2, low + T, S.uv('twoway'), -0.02); glows.add(put(q, d, low + T * 0.6, -0.5), [0.5, 0.36, 0.08], 1.3, 0.5);
  }
}
/** Nothing else stands on this stretch: other signs would only be in the way. */
export const quiet = (leg: Leg, s: number): boolean => closes(leg) && s < ONE_WAY.after + 30;
