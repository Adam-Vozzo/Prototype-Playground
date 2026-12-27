/** From where the hero was, thirty times a second, to a line of few points: without what was walked in vain, and thinned. */

/** A stay at one place, or a round that comes back to it, is taken out, unless something was used on the way or a ride brought it back. */
export function straighten(seen, acts = []) {
  const out = [];
  for (let i = 0; i < seen.length; ) {
    const a = seen[i];
    out.push({ i, a });
    let next = i + 1;
    if (a[3] && !a[4])
      // Half a second at least: what is shorter is no detour, and a short cut there may go through the post one walked round.
      for (let k = seen.length - 1; k > i + 15; k--) {
        const b = seen[k];
        if (!b[3] || b[4] || Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.45 || Math.abs(a[1] - b[1]) > 0.25) continue;
        if (acts.some((n) => n >= i && n <= k)) continue;
        next = k;
        break;
      }
    i = next;
  }
  return out;
}
/** Leaves out every point that lies within `slack` of the line between those that stay. */
export function thin(pts, slack) {
  const keep = new Set([0, pts.length - 1]),
    todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [i, j] = todo.pop(),
      [a, b] = [pts[i], pts[j]],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9;
    let most = slack,
      at = -1;
    for (let k = i + 1; k < j; k++) {
      const p = pts[k],
        t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / len)),
        far = Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
      if (far > most) (most = far), (at = k);
    }
    if (at > 0) keep.add(at), todo.push([i, at], [at, j]);
  }
  return [...keep].sort((a, b) => a - b);
}
/** `plain(a, b)`: the ground between them, if one can simply walk from the one to the other. `pts`: x, y, z in decimetres of the room, one after another; `foot`: one letter a point, g on the ground, r on a ride, a in the air. `slack`: metres a point may lie off the line and be left out. */
export function trace(seen, acts = [], plain = () => null, slack = 0.18) {
  const all = straighten(seen, acts),
    way = [];
  // Pull the string: somebody who walks by points goes round corners that aren't there.
  for (let i = 0; i < all.length; ) {
    way.push(all[i]);
    let next = i + 1;
    for (let k = Math.min(all.length - 1, i + 150); k > i + 6; k -= 4) {
      // Over something that moves nothing is pulled straight: it would be taken for the floor.
      if (all.slice(i, k + 1).some((o) => o.a[4])) continue;
      const ground = !acts.some((n) => n >= all[i].i && n <= all[k].i) && plain(all[i].a, all[k].a);
      if (!ground) continue;
      way.push(...ground.map((a) => ({ i: all[i].i, a })));
      next = k;
      break;
    }
    i = next;
  }
  // The first and the last of every ride stay, and what is next to them: between two points of the floor a board that stands up half the time was floor.
  const line = way.map((o) => o.a),
    ends = [0, ...line.flatMap((a, k) => (k && !!a[4] !== !!line[k - 1][4] ? [k - 1, k] : [])), line.length - 1],
    keep = [...new Set(ends.slice(1).flatMap((k, n) => thin(line.slice(ends[n], k + 1), slack).map((q) => q + ends[n])))],
    pts = [],
    knots = [];
  let foot = '';
  for (const k of keep) {
    const { a } = way[k];
    pts.push(...a.slice(0, 3).map((n) => Math.round(n * 10)));
    foot += a[4] ? 'r' : a[3] ? 'g' : 'a';
  }
  for (const n of acts) {
    const k = keep.findIndex((q) => way[q].i >= n);
    if (k >= 0) knots.push(k);
  }
  return { pts, foot, ...(knots.length ? { knots } : {}) };
}

/**
 * The rooms as they are in this state of the story. A room is made for whoever comes in, and its neighbours are made ahead, so with other stitches or
 * later in the story every one that stands is out of date, not only the one the hero is in: a Court made too soon still has its fight in it.
 */
export async function afresh(g, d, room, state) {
  if (g.__state === state) return;
  g.__state = state;
  // Away first: that is what gives the hero the stitches.
  await d.start(room === 'thrums.heap' ? 'dye.madder' : 'thrums.heap');
  for (const id of [...d.w.sites.keys()]) d.w.retire(id);
  for (let i = 0; i < 300 && d.w.sites.get(room)?.stale; i++) await d.frame();
}
