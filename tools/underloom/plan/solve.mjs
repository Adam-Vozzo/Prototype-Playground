// Plays a plan without a game. Everything rests on one fact: gaining something never closes a way, so from any spot it is always
// best to pick up all you can reach AND come back from. Only one-way steps are real choices, and those are searched.
import { flagTerm, readNeed } from '../../../src/prototypes/underloom/world/need.ts';

/** The atlas boiled down to numbers: rooms, one-way edges, and "terms" (stitches, keys, flags, open latches). */
export function compile(atlas, { starting = [], start, skill = false }) {
  const rooms = [...atlas.rooms.keys()],
    at = new Map(rooms.map((r, i) => [r, i])),
    terms = [],
    term = new Map();
  const T = (t) => {
    if (!term.has(t)) {
      term.set(t, terms.length);
      terms.push(t);
    }
    return term.get(t);
  };
  /** Things to pick up or do: those that open ways, and those that don't. */
  const things = [];
  for (const [id, r] of atlas.rooms) {
    for (const it of r.plan.items ?? []) {
      const gives = it.kind === 'stitch' || it.kind === 'key' || it.kind === 'head' ? String(it.what ?? it.id) : null;
      things.push({ id: it.id, room: at.get(id), kind: it.kind, need: it.needs, gives, what: it.what });
    }
    for (const e of r.plan.events ?? []) things.push({ id: flagTerm(e.flag), room: at.get(id), kind: 'event', need: e.needs, gives: flagTerm(e.flag), mins: e.mins ?? 0 });
  }
  // Only what some Need asks for can matter to where you can go.
  const asked = new Set();
  const ask = (n) => readNeed(n).flat().forEach((t) => asked.add(t));
  for (const d of atlas.doors.values()) {
    ask(d.needs);
    ask(d.back);
    if (skill) ask(d.orBySkill);
  }
  for (const t of things) ask(t.need);
  const edges = [];
  const num = (alts) => alts.map((all) => all.map(T));
  for (const d of atlas.doors.values()) {
    if (!at.has(d.a) || !at.has(d.b)) continue;
    const latch = d.kind === 'latch' ? T('@' + d.id) : -1;
    for (const [from, to] of [
      [d.a, d.b],
      [d.b, d.a],
    ]) {
      const need = atlas.need(d, from);
      if (!need) continue;
      // Only the approaches that normally use 'needs' get another choice.
      if (skill && d.orBySkill !== undefined && (from === d.a || d.back === undefined)) need.push(...readNeed(d.orBySkill));
      // From its own side a latch simply opens; from the other it has to have been opened.
      const alts = num(need).map((all) => (latch >= 0 && from !== d.from ? [...all, latch] : all));
      edges.push({ door: d, from: at.get(from), to: at.get(to), alts });
    }
    if (latch >= 0) {
      const side = d.from === d.a || d.from === d.b ? d.from : d.a;
      things.push({ id: '@' + d.id, room: at.get(side), kind: 'latch', need: side === d.a ? d.needs : (d.back ?? d.needs), gives: '@' + d.id });
    }
  }
  for (const t of things) {
    t.alts = num(readNeed(t.need));
    t.term = t.gives !== null && (asked.has(t.gives) || t.kind === 'latch' || t.kind === 'stitch' || t.kind === 'key') ? T(t.gives) : -1;
  }
  const out = rooms.map(() => []),
    into = rooms.map(() => []),
    lying = rooms.map(() => []);
  for (const e of edges) out[e.from].push(e), into[e.to].push(e);
  for (const t of things) lying[t.room].push(t);
  const have = new Set(starting.map(T));
  return { atlas, rooms, at, terms, term, things, edges, out, into, lying, asked, have, start: at.get(start) };
}

const ok = (alts, K) => alts.some((all) => all.every((t) => K.has(t)));
export const passes = ok;

function flood(from, links, end, K) {
  const seen = new Set([from]),
    todo = [from];
  while (todo.length)
    for (const e of links[todo.pop()])
      if (!seen.has(e[end]) && ok(e.alts, K)) {
        seen.add(e[end]);
        todo.push(e[end]);
      }
  return seen;
}
export const ahead = (w, from, K) => flood(from, w.out, 'to', K);

/** Take everything that costs nothing: all that lies where you can go and come back. `leave`: terms this player never picks up. */
export function settle(w, from, K0, leave) {
  const K = new Set(K0);
  for (;;) {
    const fwd = flood(from, w.out, 'to', K),
      back = flood(from, w.into, 'from', K);
    const home = [...fwd].filter((r) => back.has(r));
    let more = false;
    for (const r of home)
      for (const t of w.lying[r])
        if (t.term >= 0 && !K.has(t.term) && !leave?.has(t.term) && ok(t.alts, K)) {
          K.add(t.term);
          more = true;
        }
    if (!more) return { home: new Set(home), fwd, K };
  }
}
const keyOf = (s) => Math.min(...s.home) + ':' + [...s.K].sort((a, b) => a - b).join(',');

/**
 * Can this player bring about `goal(settled)`, playing as well as possible from here? Returns the settled state it held in, or null.
 * With `all`, returns every settled state on every path instead (the ways a player can come to stand somewhere).
 */
export function search(w, from, K, goal, { leave, all = false, limit = 4000 } = {}) {
  const seen = new Set(),
    found = [];
  const todo = [[from, K]];
  while (todo.length) {
    const s = settle(w, ...todo.pop(), leave),
      key = keyOf(s);
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size > limit) throw new Error('too many one-way choices to search');
    if (goal(s)) {
      if (!all) return s;
      found.push(s);
    }
    for (const r of s.home) for (const e of w.out[r]) if (!s.home.has(e.to) && ok(e.alts, s.K)) todo.push([e.to, s.K]);
  }
  return all ? found : null;
}

/** The fewest of `from` that still let `works` hold: drops them one at a time. */
export function fewest(from, works) {
  let keep = new Set(from);
  for (const t of from) {
    const less = new Set(keep);
    less.delete(t);
    if (works(less)) keep = less;
  }
  return keep;
}

/**
 * Soft locks. A player can only be stuck after a step they can't take back, so each such step is tried by a player who has missed as much
 * as they could have. What they missed is found by asking what saves them, and taking that away, one thing at a time.
 */
export function locks(w, goal, goalName) {
  const out = [];
  /** A latch opened from here is open behind you too. */
  const own = (e) => (e.door.kind === 'latch' ? [w.term.get('@' + e.door.id)] : []);
  const oneWay = w.edges.filter((e) => {
    const back = w.out[e.to].find((o) => o.door === e.door);
    if (!back) return true;
    // Is there any way of meeting the way in that doesn't also meet the way back?
    return e.alts.some((all) => !ok(back.alts, new Set([...all, ...w.have, ...own(e)])));
  });
  for (const e of oneWay) {
    const tried = new Set(),
      todo = [new Set()];
    let bad = null,
      n = 0;
    while (todo.length && !bad) {
      const leave = todo.shift(),
        key = [...leave].sort((a, b) => a - b).join();
      if (tried.has(key)) continue;
      tried.add(key);
      if (++n > 1500) {
        out.push({ edge: e, unsure: true });
        break;
      }
      for (const s of search(w, w.start, w.have, (s) => s.home.has(e.from) && ok(e.alts, s.K), { leave, all: true })) {
        const free = (K) => !!search(w, e.to, new Set([...K, ...own(e)]), goal);
        if (!free(s.K)) {
          const end = settle(w, e.to, new Set([...s.K, ...own(e)]));
          // What would have saved them: everything they could have had, less what makes no difference.
          const most = new Set(w.things.filter((t) => t.term >= 0).map((t) => t.term));
          const saves = free(most) ? [...fewest([...most].filter((t) => !s.K.has(t)), (x) => free(new Set([...s.K, ...x])))].map((t) => w.terms[t]) : null;
          bad = { edge: e, goal: goalName, lacks: saves, rooms: [...end.home].map((r) => w.rooms[r]) };
          break;
        }
        for (const t of fewest([...s.K].filter((t) => !w.have.has(t)), (K) => free(new Set([...K, ...w.have])))) if (!leave.has(t)) todo.push(new Set([...leave, t]));
      }
    }
    if (bad) out.push(bad);
  }
  return { oneWay, locks: out };
}
