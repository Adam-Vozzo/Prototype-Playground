/**
 * The editor. Takes a grid that says what a bar should feel like and cuts a drum tape to fit it, the way a person with
 * a razor blade would: find a stretch that already nearly does it, let it run, and only cut where it goes wrong.
 * Then a few rationed tricks. Pure: same seed, same bar.
 */
import type { Rng } from '../core/rng';
import { type KitId, type Role, rolesOf, TAPE_STEPS } from './drums';

/** One piece of tape. Times are in 16ths and may be fractions. */
export interface Slice {
  s: number;
  n: number;
  take: number;
  /** Where on the tape, in steps. */
  src: number;
  g: number;
  /** Playback speed on top of the tempo; `to` slides there over the slice. */
  rate: number;
  to?: number;
  rev?: boolean;
  role: Role;
}
/** Remembers what was used lately, so nothing comes round too soon. */
export interface Memory {
  last: string[];
  edits: number;
}
export const newMemory = (): Memory => ({ last: [], edits: 0 });

export interface ChopOpts {
  kit: KitId;
  /** 14 or 16 characters: K k S g h . */
  grid: string;
  /** 1–4: how short the pieces and how many tricks. */
  level: number;
  takes: readonly number[];
  /** Bar 4, 8… of a phrase. 0 = no, 1 = small fill, 2 = big one. */
  turn: number;
  /** False with calmer music: no ratchets, no stutters. */
  tricks: boolean;
  rng: Rng;
  memory: Memory;
}

const CUTS: readonly (readonly (readonly number[])[])[] = [
  [[16], [8, 8]],
  [[8, 8], [6, 6, 4], [6, 4, 6], [4, 4, 8]],
  [[6, 6, 4], [4, 4, 4, 4], [3, 3, 2, 3, 3, 2], [6, 4, 6], [4, 4, 8]],
  [[3, 3, 2, 3, 3, 2], [2, 2, 2, 2, 2, 2, 2, 2], [4, 4, 4, 4], [3, 3, 4, 3, 3], [6, 4, 6]],
];
const CUTS14: readonly (readonly number[])[] = [[4, 4, 6], [6, 4, 4], [4, 3, 4, 3], [2, 2, 2, 2, 2, 2, 2]];

const tapes = new Map<KitId, Role[][]>();
export function tapeRoles(kit: KitId): Role[][] {
  let t = tapes.get(kit);
  if (!t) tapes.set(kit, (t = [0, 1, 2].map((i) => rolesOf(kit, i))));
  return t;
}
const loud = (r: Role) => r === 'K' || r === 'S' || r === 't';
const fits = (want: string, have: Role): boolean =>
  want === have || (want === 'k' && have === 'K') || (want === 'h' && (have === 'o' || have === '.')) || (want === '.' && !loud(have));

/** The best place on the tape to start for a grid from step `at`, looking `n` steps ahead. */
function find(o: ChopOpts, at: number, n: number, want: string): Slice {
  const roles = tapeRoles(o.kit);
  let best = -1e9;
  let take = o.takes[0];
  let src = 0;
  for (const t of o.takes) for (let i = 0; i <= TAPE_STEPS - n; i++) {
    const have = roles[t][i];
    if (!(want === 'k' ? have === 'k' || have === 'K' : want === 'h' || want === '.' ? have === 'h' || have === 'o' || have === '.' : have === want)) continue;
    let s = o.rng() * 2.2;
    for (let j = 1; j < n; j++) {
      const w = o.grid[at + j] ?? '.';
      const h = roles[t][i + j];
      s += fits(w, h) ? (loud(h) ? 1.4 : 0.6) : loud(h) ? -2.2 : w === 'S' || w === 'K' ? -1 : 0;
    }
    // the same bit of tape in the same place in the bar is what makes a loop sound like a loop
    const seen = o.memory.last.lastIndexOf(`${t}.${i}`);
    if (seen >= 0) s -= 4 * ((seen + 1) / o.memory.last.length);
    if (s > best) {
      best = s;
      take = t;
      src = i;
    }
  }
  o.memory.last.push(`${take}.${src}`);
  if (o.memory.last.length > 7) o.memory.last.shift();
  return { s: at, n, take, src, g: want === 'k' && roles[take][src] === 'K' ? 0.55 : 1, rate: 1, role: roles[take][src] };
}

/** Clear [from, to) and lay `put` there. What was playing carries on afterwards. */
export function splice(list: Slice[], from: number, to: number, put: Slice[], resume = true): Slice[] {
  const out: Slice[] = [];
  for (const c of list) {
    const end = c.s + c.n;
    if (end <= from + 1e-6 || c.s >= to - 1e-6) {
      out.push(c);
      continue;
    }
    if (c.s < from) out.push({ ...c, n: from - c.s });
    if (end > to && resume) out.push({ ...c, s: to, n: end - to, src: c.src + (to - c.s) });
  }
  out.push(...put);
  return out.sort((a, b) => a.s - b.s);
}
const under = (list: Slice[], s: number): Slice | undefined => list.find((c) => c.s <= s + 1e-6 && c.s + c.n > s + 1e-6);

/** Every place a sound happens; 'h' means anything that isn't a drum. */
function hits(kit: KitId, takes: readonly number[], role: Role): { take: number; src: number }[] {
  const out: { take: number; src: number }[] = [];
  const ok = (r: Role) => r === role || (role === 'h' && (r === 'o' || r === 'm' || r === '.'));
  for (const take of takes) tapeRoles(kit)[take].forEach((r, src) => ok(r) && src < TAPE_STEPS - 1 && out.push({ take, src }));
  return out.length ? out : [{ take: takes[0], src: 0 }];
}

export function chop(o: ChopOpts): Slice[] {
  const { grid, rng } = o;
  const len = grid.length;
  const roles = tapeRoles(o.kit);
  const lv = Math.max(1, Math.min(4, o.level));
  let list: Slice[] = [];
  let at = 0;
  for (const n of len === 14 ? rng.pick(CUTS14) : rng.pick(CUTS[lv - 1])) {
    let cur = find(o, at, n, grid[at]);
    list.push(cur);
    for (let i = 1; i < n; i++) {
      const w = grid[at + i];
      const have = roles[cur.take][cur.src + (at + i - cur.s)];
      const wrong = ((w === 'K' || w === 'S') && have !== w) || (loud(have) && !fits(w, have)) || (w === 'g' && have !== 'g' && rng() < 0.55) || (w === 'k' && have !== 'k' && have !== 'K' && rng() < 0.7);
      if (!wrong) continue;
      const rest = n - i;
      cur.n = at + i - cur.s;
      cur = find(o, at + i, rest, w);
      list.push(cur);
    }
    at += n;
  }

  // ── tricks, rationed ──
  const calm = o.memory.edits >= 4;
  o.memory.edits = 0;
  const quota = calm ? 0 : [0, 1, 2, 3, 5][lv];
  let used = 0;
  const p = (a: number) => used < quota && rng() < a;
  const P = (...a: number[]) => a[lv - 1];
  const did = () => used++;

  // air sucked in before the snare
  for (let s = 2; s < len; s++) if (grid[s] === 'S' && grid[s - 1] !== 'K' && p(P(0.04, 0.07, 0.09, 0.12))) {
    const h = rng.pick(hits(o.kit, o.takes, 'S'));
    list = splice(list, s - 1, s, [{ s: s - 1, n: 1, take: h.take, src: h.src, g: 0.55, rate: 1, rev: true, role: 'g' }]);
    did();
  }
  // a missing kick
  for (let s = 1; s < len; s++) if (grid[s] === 'K' && p(P(0.05, 0.08, 0.08, 0.07))) {
    const h = rng.pick(hits(o.kit, o.takes, 'h'));
    list = splice(list, s, s + 1, [{ s, n: 1, take: h.take, src: h.src, g: 1, rate: 1, role: 'h' }]);
    did();
  }
  if (o.tricks && lv > 1) {
    // small things change pitch, the backbeat never does
    for (const c of list) if ((c.role === 'g' || c.role === 'h') && c.n <= 2 && p(P(0, 0.05, 0.08, 0.11))) {
      c.rate = rng() < 0.6 ? 1.189 : 0.749;
      did();
    }
    const ratchet = (s: number, k: number) => {
      const c = under(list, s);
      if (!c) return;
      const src = c.src + (s - c.s);
      if (src > TAPE_STEPS - 1) return;
      const up = rng() < 0.5;
      list = splice(list, s, s + 1, Array.from({ length: k }, (_, i) => ({ s: s + i / k, n: 1 / k, take: c.take, src, g: up ? 0.55 + (0.45 * (i + 1)) / k : 1 - (0.4 * i) / k, rate: 1 + (lv > 2 && k > 2 ? 0.06 * i : 0), role: c.role })));
      did();
    };
    for (const s of [6, 7, 10, 11, 13, 14, 15]) {
      if (s >= len) break;
      if (s >= 14 && p(P(0, 0, 0.05, 0.1))) ratchet(s, 4);
      else if (s >= 13 && p(P(0, 0.03, 0.09, 0.14))) ratchet(s, 3);
      else if (p(P(0, 0.05, 0.09, 0.13))) ratchet(s, 2);
    }
    // the needle sticks for half a bar
    if (len === 16 && o.turn && p(P(0, 0.16, 0.34, 0.45))) {
      const c = under(list, 8) ?? list[0];
      const L = rng.pick(lv > 3 ? [3, 3, 1.5, 2] : [3, 3, 2]);
      const src = Math.min(TAPE_STEPS - 3, c.src + (8 - c.s));
      const put: Slice[] = [];
      for (let s = 8, i = 0; s < 16; s += L, i++) put.push({ s, n: Math.min(L, 16 - s), take: c.take, src, g: 1, rate: 1 + (lv > 2 ? 0.045 * i : 0), role: c.role });
      list = splice(list, 8, 16, put);
      did();
    } else if (len === 16 && lv > 2 && o.turn && p(P(0, 0, 0.16, 0.24))) {
      // tape stretched until you can hear the splices
      const c = rng.pick(hits(o.kit, o.takes, 'S'));
      const put: Slice[] = [];
      for (let i = 0; i < 8; i++) put.push({ s: 12 + i * 0.5, n: 0.5, take: c.take, src: Math.min(TAPE_STEPS - 1.6, c.src + i * 0.13), g: 0.8 + 0.03 * i, rate: 0.84, role: 'S' });
      list = splice(list, 12, 16, put);
      did();
    } else if (lv > 2 && o.turn && p(P(0, 0, 0.18, 0.2))) {
      // somebody leans on the reel
      const c = under(list, len - 3) ?? list[0];
      const s = len - 3;
      list = splice(list, s, len, [{ s, n: 3, take: c.take, src: Math.min(TAPE_STEPS - 3, c.src + (s - c.s)), g: 1, rate: 1, to: 0.35, role: c.role }]);
      did();
    }
    // a hole before the downbeat
    if (o.turn && p(P(0, 0.06, 0.12, 0.16))) {
      list = splice(list, len - (rng() < 0.5 ? 1 : 2), len, [], false);
      did();
    }
  }
  // big turns end on the third tape, where he shows off
  if (o.turn === 2 && lv > 1 && used < 3 && len === 16 && rng() < 0.7) {
    const from = lv > 2 && rng() < 0.4 ? 8 : 12;
    list = splice(list, from, 16, [{ s: from, n: 16 - from, take: 2, src: 16 + from, g: 1, rate: 1, role: roles[2][16 + from] }]);
  }
  o.memory.edits = used;
  // whatever happens, somebody hits a snare
  if (!list.some((c) => c.role === 'S' || Array.from({ length: Math.ceil(c.n) }, (_, i) => roles[c.take][Math.min(TAPE_STEPS - 1, Math.floor(c.src) + i)]).includes('S'))) {
    const h = rng.pick(hits(o.kit, o.takes, 'S'));
    list = splice(list, 12, 14, [{ s: 12, n: 2, take: h.take, src: Math.min(TAPE_STEPS - 2, h.src), g: 1, rate: 1, role: 'S' }]);
  }
  return list;
}

/** Quarter, half, sixty-fourth: snares pile up from step `from`, then `gap` steps of nothing before the drop. */
export function rush(kit: KitId, rng: Rng, from = 0, to = 16, gap = 2, calm = false): Slice[] {
  const pool = hits(kit, [0, 1], 'S');
  const a = rng.pick(pool);
  const b = rng.pick(pool);
  const end = to - gap;
  const out: Slice[] = [];
  const span = end - from;
  for (let s = from; s < end - 1e-6; ) {
    const k = (s - from) / span;
    const d = k < 0.57 ? 1 : k < 0.86 || calm ? 0.5 : 0.25;
    const h = out.length % 3 === 2 ? b : a;
    out.push({ s, n: Math.min(d, end - s), take: h.take, src: h.src, g: 0.3 + 0.7 * k ** 1.2, rate: 1 + 0.45 * k, role: 'S' });
    s += d;
  }
  return out;
}
/** The bouncing ball: hits that start `first` steps apart and close up by `r` each time (or open out, r > 1). */
export function roll(kit: KitId, rng: Rng, role: Role, from: number, to: number, first: number, r: number, rate: [number, number], gain: [number, number]): Slice[] {
  const h = rng.pick(hits(kit, [0, 1], role));
  const out: Slice[] = [];
  let d = first;
  for (let s = from; s < to - 0.05; s += d, d *= r) {
    const k = (s - from) / (to - from);
    out.push({ s, n: Math.min(Math.max(0.2, d), 2, to - s), take: h.take, src: h.src, g: gain[0] + (gain[1] - gain[0]) * k, rate: rate[0] + (rate[1] - rate[0]) * k, role });
  }
  return out;
}
/** The third performance, from its `src` step, filling the end of a bar. */
export function fill(kit: KitId, from: number, len = 16): Slice[] {
  return [{ s: from, n: len - from, take: 2, src: 32 - (len - from), g: 1, rate: 1, role: tapeRoles(kit)[2][32 - (len - from)] }];
}
