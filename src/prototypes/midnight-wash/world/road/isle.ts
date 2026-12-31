import { CLOSE, closes, LANE, ONE_WAY, type Leg } from '../../core/leg';
import { K, type Brush } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { signs } from '../signs';
import { board, cut, decal, put, tube } from './kit';

/** How far right of the centre line the island reaches. Nothing on it is solid (the sim lets you through), so it's all paint and rubber. */
const KERB = { a: 0.35, b: 1.35 }, ORANGE: Brush = { color: [0.95, 0.27, 0.05], kind: K.STEEL }, WHITE: Brush = { color: [0.92, 0.92, 0.88], kind: K.REFLECT }, POST: Brush = { color: [0.5, 0.54, 0.58], kind: K.STEEL };

/**
 * Off a fork onto a two-way road, read from left to right at 200 km/h: your lane goes on, the other one closes behind soft posts, an island with a lit
 * arrow stands where it was, and only behind that, in plain sight on the far side, does the oncoming lane begin.
 */
export function isle(c: ChunkCtx): void {
  const { leg, from, to, solid: m, glows } = c; if (!closes(leg) || from > ONE_WAY.after + 120) return;
  const S = signs(), w = (leg.spec.lanes * LANE) / 2, here = (s: number): boolean => s >= from && s < to && !leg.inTunnel(s), lit = (glow: number): Brush => ({ color: [1, 1, 1], kind: K.SIGN, glow });
  const shut = (s: number): number => w - (w * Math.min(1, Math.max(0, (s - CLOSE.from) / (CLOSE.to - CLOSE.from))));

  // Arrows: straight on in yours, and in the other one bending your way three times.
  m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL });
  for (const s of [44, 92, 140, 214]) if (here(s)) decal(m, leg, s, 5.4, -w / 2, 1.5, S.uv('paint:ahead'));
  for (const s of [30, 62, 94]) if (here(s)) decal(m, leg, s, 5.4, w / 2, 1.75, S.uv('paint:left'));
  // Past the island, the first arrows of the other side point at you.
  for (const s of [ONE_WAY.after + 60, ONE_WAY.after + 110]) if (here(s)) { const [u0, v0, u1, v1] = S.uv('paint:ahead'); m.use({ color: [0.82, 0.82, 0.78], kind: K.DECAL }); decal(m, leg, s, 5.4, w / 2, 1.5, [u1, v1, u0, v0]); }

  // Soft orange posts along the closing line, every 6 m, then along the island's flank.
  for (let s = CLOSE.from + 10; s < CLOSE.to; s += 6) if (here(s)) soft(shut(s) + 0.45, s);
  for (let s = CLOSE.island + 6; s < ONE_WAY.after + 44; s += 6) if (here(s)) soft(0, s);
  function soft(d: number, s: number): void {
    const q = cut(leg, s); tube(m, q, [[d, 0, 0], [d, 0.05, 0]], 0.17, 0.15, { color: [0.12, 0.12, 0.14] }, 6); tube(m, q, [[d, 0.05, 0], [d, 0.86, 0]], 0.055, 0.05, ORANGE, 6);
    for (const h of [0.5, 0.7]) tube(m, q, [[d, h, 0], [d, h + 0.1, 0]], 0.062, 0.062, WHITE, 6); glows.add(put(q, d, 0.66, -0.08), [1, 0.42, 0.1], 0.16, -1);
  }

  // The island: two rows of the same posts, close together, on a pale painted tongue.
  for (let s = CLOSE.to + 10; s < CLOSE.island; s += 4) if (here(s)) { soft(KERB.a, s); soft(KERB.b + 0.5 * Math.min(1, (s - CLOSE.to) / 30), s + 2); }
  // Where the first car of the other side waits for the road to widen.
  if (here(ONE_WAY.after + 24)) { const p = cut(leg, ONE_WAY.after + 24), q = cut(leg, ONE_WAY.after + 24.5); m.use({ color: [0.8, 0.8, 0.77], kind: K.MARKING }); m.quad(put(p, 0.35, 0.025), put(p, w - 0.1, 0.025), put(q, w - 0.1, 0.025), put(q, 0.35, 0.025), { roads: [[p.s, 0.35, 0], [p.s, w, 0], [q.s, w, 0], [q.s, 0.35, 0]] }); }
  // On its nose, the board you steer by: a blue disc, keep left, over chevrons, lit from inside; behind it a lantern that blinks.
  if (here(CLOSE.to + 6)) {
    const q = cut(leg, CLOSE.to + 6), d = (KERB.a + KERB.b) / 2, [u0, v0, u1, v1] = S.uv('stripes'), n = 0.46;
    for (const o of [-0.3, 0.3]) tube(m, q, [[d + o, 0, 0.05], [d + o, 2.35, 0.05]], 0.05, 0.05, ORANGE, 6);
    m.use({ color: [0.1, 0.1, 0.13], kind: K.METAL }); { const [x, y, z] = put(q, d, 0.42, 0.06); m.near(q.s, 98, 1.4).box(x, y, z, q.heading, 1.04, 1.86, 0.08); }
    m.use(lit(0.95)); board(m, q, d - n, 1.3, d + n, 1.3 + n * 2, S.uv('keep'), -0.01); m.use(lit(0.5)); board(m, q, d - n, 0.48, d + n, 1.24, [u0, v0, u0 + (u1 - u0) * 0.55, v1], -0.01);
    m.use({ color: [1, 0.55, 0.05], kind: K.FLASH, glow: 1, seed: 0.2 }); { const [x, y, z] = put(q, d, 2.36, 0.05); m.box(x, y, z, q.heading, 0.24, 0.24, 0.2); } glows.add(put(q, d, 2.48, -0.1), [1, 0.5, 0.06], 1, 1); glows.add(put(q, d, 1.75, -0.3), [0.16, 0.3, 0.8], 1.1, 0.6);
  }
  // The sign that says so, twice: where the lane starts to close, on your side, and across the road from the island.
  for (const [s, side] of [[CLOSE.from - 22, -1], [CLOSE.from + 46, 1], [CLOSE.to + 34, -1]] as const) if (here(s)) {
    const q = cut(leg, s), W = 1.5, T = 1.9, d = side * (q.half + 0.42 + W / 2), low = 2.0;
    for (const o of [-0.45, 0.45]) tube(m, q, [[d + o, -0.6, 0.08], [d + o, low + T, 0.08]], 0.05, 0.05, POST, 5);
    m.use(lit(0.55)); board(m, q, d - W / 2, low, d + W / 2, low + T, S.uv('twoway'), -0.02); glows.add(put(q, d, low + T * 0.6, -0.5), [0.5, 0.36, 0.08], 1.3, 0.5);
  }
}
/** Nothing else stands on this stretch: other signs would only be in the way. */
export const quiet = (leg: Leg, s: number): boolean => closes(leg) && s < ONE_WAY.after + 30;
