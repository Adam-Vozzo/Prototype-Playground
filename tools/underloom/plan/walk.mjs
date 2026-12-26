// A player with a rough map in their head walks the plan: nearest new thing first, old doors when something new opens them.
import { ahead, passes } from './solve.mjs';

const CROSS = 20; // seconds, for a room that doesn't say
const RIDE = 8; // extra seconds for a lift
const secs = (w, r) => w.atlas.rooms.get(w.rooms[r]).plan.secs ?? CROSS;
const mins = (w, r) => w.atlas.rooms.get(w.rooms[r]).plan.mins ?? 0;
const role = (w, r) => w.atlas.rooms.get(w.rooms[r]).plan.role;

/** Shortest times from `from`, walking through known rooms only; unknown ones are ends. */
function reach(w, from, K, known) {
  const dist = new Map([[from, 0]]),
    prev = new Map(),
    todo = [from];
  while (todo.length) {
    let i = 0;
    for (let j = 1; j < todo.length; j++) if (dist.get(todo[j]) < dist.get(todo[i])) i = j;
    const r = todo.splice(i, 1)[0];
    if (r !== from && !known.has(r)) continue;
    for (const e of w.out[r]) {
      if (!passes(e.alts, K)) continue;
      const d = dist.get(r) + (r === from ? secs(w, r) / 2 : secs(w, r)) + (e.door.kind === 'lift' ? RIDE : 0);
      if (d < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, d);
        prev.set(e.to, { r, e });
        todo.push(e.to);
      }
    }
  }
  return { dist, prev };
}

/**
 * `style`: 'typical' leaves secrets it isn't led to and won't go back more than `far` seconds for something that opens nothing;
 * 'all' wants everything; 'rush' knows the way and only fetches `wants`. All go to `end` last, the thing that finishes the game.
 * 'wander' goes where it likes: near things are likelier, nothing is certain (`rng`, and `roam`, how many seconds away still tempts).
 */
export function walk(w, { style, goal, end, wants, far = 150, rng = Math.random, roam = 45 }) {
  let here = w.start,
    clock = 0,
    explored = 0,
    travelled = 0;
  const K = new Set(w.have),
    known = new Set(),
    taken = new Set(),
    crossed = new Set(),
    byRegion = {},
    order = [],
    gains = [],
    choices = [],
    steps = [],
    /** Every door gone through and everything had, in order: what checks/road.js plays. */
    journal = [];
  const region = (r) => w.rooms[r].split('.')[0];
  const spend = (r, s, kind) => {
    clock += s;
    if (kind === 'new') explored += s;
    else travelled += s;
    const b = (byRegion[region(r)] ??= { new: 0, back: 0, rooms: 0 });
    b[kind] += s;
  };
  const count = (K, from) => {
    const f = ahead(w, from, K),
      next = new Set();
    for (const r of f) for (const t of w.lying[r]) if (t.term >= 0 && t.kind !== 'latch' && !K.has(t.term) && w.asked.has(t.gives) && passes(t.alts, K)) next.add(t.gives);
    return [...next];
  };
  const useful = (t) => (style === 'rush' ? wants.has(t.term) || t.kind === 'latch' : true);
  const lift = (r) => {
    for (const t of w.lying[r]) {
      if (taken.has(t) || !passes(t.alts, K) || !useful(t)) continue;
      taken.add(t);
      if (t.kind !== 'latch') journal.push({ room: w.rooms[r], id: t.id, kind: t.kind, what: t.gives ?? t.what, clock });
      if (t.mins) spend(r, t.mins * 60, 'new');
      if (t.term < 0 || K.has(t.term)) continue;
      const before = new Set(K);
      K.add(t.term);
      if (t.kind === 'latch') continue;
      const doors = [];
      for (const e of w.edges)
        if (known.has(e.from) && !crossed.has(e.door.id) && !passes(e.alts, before) && passes(e.alts, K))
          doors.push({
            door: e.door.id,
            room: w.rooms[e.from],
            to: w.rooms[e.to],
          });
      const things = w.things.filter((o) => o.kind !== 'latch' && known.has(o.room) && !taken.has(o) && !passes(o.alts, before) && passes(o.alts, K)).map((o) => ({ id: o.id, kind: o.kind, room: w.rooms[o.room] }));
      gains.push({
        what: t.gives,
        kind: t.kind,
        room: w.rooms[r],
        clock,
        rooms: known.size,
        doors,
        things,
        next: count(K, r),
        names: Object.fromEntries(doors.map((d) => [d.door, 1])),
      });
      lift(r); // it may open something right here
      return;
    }
  };
  const arrive = (r) => {
    here = r;
    if (!known.has(r)) {
      known.add(r);
      order.push(w.rooms[r]);
      (byRegion[region(r)] ??= { new: 0, back: 0, rooms: 0 }).rooms++;
      spend(r, mins(w, r) * 60, 'new');
      steps.push({ room: w.rooms[r], clock });
    }
    lift(r);
  };
  /** The secrets this one happens to notice: about half. */
  const fond = new Set(style === 'wander' ? w.rooms.map((_, r) => r).filter(() => rng() < 0.5) : []);
  const first = count(K, here);
  arrive(here);
  const done = () => goal({ home: new Set([here]), K, at: here });
  for (let guard = 0; guard < 5000; guard++) {
    if (style !== 'all' && done()) break;
    const { dist, prev } = reach(w, here, K, known);
    let best = null;
    const offers = [];
    const offer = (r, cost) => {
      if (r !== here && style === 'wander') offers.push({ r, cost });
      if (r !== here && cost < (best?.cost ?? Infinity)) best = { r, cost };
    };
    for (const [r, d] of dist) {
      if (style === 'rush') continue;
      const worth = w.lying[r].filter((t) => !taken.has(t) && t.kind !== 'latch' && passes(t.alts, K));
      if (!known.has(r)) {
        if ((style === 'typical' || (style === 'wander' && !fond.has(r))) && role(w, r) === 'secret' && !w.lying[r].some((t) => wants?.has(t.term))) continue;
        if (r === end?.room) continue;
        // On from where you came is easier to choose than back past it.
        offer(r, d + (region(r) !== region(here) ? 25 : 0) + (prev.get(r).e.door.kind === 'drop' ? 15 : 0));
      } else if (worth.length) {
        const opens = worth.some((t) => t.term >= 0 && w.asked.has(t.gives));
        if (opens || style === 'all') offer(r, d + 20);
        else if (d < far) offer(r, d + 40);
      }
    }
    if (offers.length) {
      const least = Math.min(...offers.map((o) => o.cost));
      let total = 0;
      for (const o of offers) total += o.w = Math.exp(-(o.cost - least) / roam);
      let x = rng() * total;
      best = offers.find((o) => (x -= o.w) <= 0) ?? offers.at(-1);
      choices.push({
        clock,
        here: w.rooms[here],
        regions: new Set(offers.map((o) => region(o.r))).size,
        n: offers.length,
      });
    }
    if (style === 'rush') {
      // Knows the building: nearest wanted thing that can be had now, else whatever way leads on.
      const all = reach(w, here, K, new Set(w.rooms.keys()));
      for (const [r, d] of all.dist) if (w.lying[r].some((t) => !taken.has(t) && t.term >= 0 && wants.has(t.term) && t.kind !== 'latch' && passes(t.alts, K))) offer(r, d);
      if (best) best.path = all.prev;
    }
    if (!best && end && here !== end.room && passes(end.alts, K)) {
      const all = reach(w, here, K, new Set(w.rooms.keys()));
      if (all.dist.has(end.room)) best = { r: end.room, path: all.prev };
    }
    if (!best) break;
    const path = [];
    const links = best.path ?? prev;
    for (let r = best.r; r !== here; r = links.get(r).r) path.unshift(links.get(r).e);
    for (const e of path) {
      const s = (known.has(e.from) ? secs(w, e.from) : 0) * (e.from === here && path[0] === e ? 0.5 : 1) + (e.door.kind === 'lift' ? RIDE : 0);
      spend(e.from, s, 'back');
      crossed.add(e.door.id);
      journal.push({ room: w.rooms[e.from], door: e.door.id, to: w.rooms[e.to], clock });
      arrive(e.to);
    }
  }
  return {
    style,
    clock,
    explored,
    travelled,
    byRegion,
    order,
    gains,
    first,
    known,
    taken,
    K,
    steps,
    choices,
    journal,
    finished: done(),
    at: w.rooms[here],
  };
}
