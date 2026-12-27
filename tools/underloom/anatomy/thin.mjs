// For far.mjs: fewer triangles in the same shape. An edge is folded away where that changes the picture least, corner on to corner, so what is square stays square: a wall in thirty
// pieces is a wall in two, a roof keeps its ridge, and small ledges go before large ones. (Garland and Heckbert's quadrics, with nothing but the ends of an edge to choose from.)

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A plane n·x + d = 0 as a quadric, k times. */
const plane = (n, d, k) => [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d].map((v) => v * k);
const add = (q, p) => {
  for (let i = 0; i < 10; i++) q[i] += p[i];
};
const off = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];

/**
 * `tris`: { v: three numbers of corners, look: what it is painted with, ... }, `at`: the corners. Two triangles of another `look` keep the line between them. Until there are `limit`, or until
 * the next step would cost more than `dear` (square metres times metres off, squared). Changes and returns the list; each gets its `n`, its first `area`, and the flat `part` it is of.
 */
export function thin(tris, at, limit, dear = Infinity) {
  const Q = new Map(),
    of = new Map(),
    quad = (i) => Q.get(i) ?? Q.set(i, new Array(10).fill(0)).get(i),
    normal = (v) => cross(sub(at[v[1]], at[v[0]]), sub(at[v[2]], at[v[0]])),
    live = new Set(tris),
    edges = new Map(),
    name = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  for (const t of tris) {
    const n = normal(t.v),
      l = Math.hypot(...n);
    if (l < 1e-6) {
      live.delete(t);
      continue;
    }
    const u = n.map((c) => c / l),
      p = plane(u, -dot(u, at[t.v[0]]), l / 2);
    t.n = u;
    t.area = l / 2;
    t.part = t;
    for (const i of t.v) {
      add(quad(i), p);
      (of.get(i) ?? of.set(i, new Set()).get(i)).add(t);
    }
    for (let k = 0; k < 3; k++) {
      const [a, b] = [t.v[k], t.v[(k + 1) % 3]],
        e = name(a, b);
      (edges.get(e) ?? edges.set(e, { a, b, by: [] }).get(e)).by.push(t);
    }
  }
  // Flat parts of one paint, so that whoever asks can give each one colour.
  const part = (t) => {
    while (t.part !== t) t = t.part = t.part.part;
    return t;
  };
  for (const { by } of edges.values())
    for (const t of by) if (t !== by[0] && t.look === by[0].look && dot(t.n, by[0].n) > 0.95 && t.rgb.every((v, k) => Math.abs(v - by[0].rgb[k]) < 0.1)) part(t).part = part(by[0]);
  for (const t of live) t.part = part(t);
  // An edge with nothing beyond it, or something else: a wall across it, or the outline would melt.
  for (const { a, b, by } of edges.values()) {
    if (by.length === 2 && by[0].look === by[1].look) continue;
    const e = sub(at[b], at[a]),
      long = Math.hypot(...e);
    for (const t of by) {
      const c = cross(e, t.n),
        l = Math.hypot(...c) || 1,
        u = c.map((v) => v / l),
        p = plane(u, -dot(u, at[a]), long * long * 0.5);
      add(quad(a), p);
      add(quad(b), p);
    }
  }
  // A heap of folds, cheapest first; what has changed since is weighed again when it comes up.
  const heap = [],
    age = new Map(),
    push = (x) => {
      let i = heap.push(x) - 1;
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p].cost <= x.cost) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = x;
    },
    pop = () => {
      const top = heap[0],
        x = heap.pop();
      if (heap.length) {
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1].cost < heap[c].cost) c++;
          if (heap[c].cost >= x.cost) break;
          heap[i] = heap[c];
          i = c;
        }
        heap[i] = x;
      }
      return top;
    },
    weigh = (a, b) => {
      const q = [...quad(a)];
      add(q, quad(b));
      const [ca, cb] = [Math.max(0, off(q, at[a])), Math.max(0, off(q, at[b]))],
        // Of two that cost nothing the short one first, or a wall becomes a fan of splinters.
        tiny = 1e-7 * dot(sub(at[a], at[b]), sub(at[a], at[b])),
        [from, to, cost] = ca < cb ? [b, a, ca] : [a, b, cb];
      push({ from, to, cost: cost + tiny, x: age.get(a) ?? 0, y: age.get(b) ?? 0, a, b });
    };
  for (const { a, b } of edges.values()) weigh(a, b);
  while (live.size > limit && heap.length) {
    const { from, to, cost, a, b, x, y } = pop();
    if (!of.has(a) || !of.has(b) || (age.get(a) ?? 0) !== x || (age.get(b) ?? 0) !== y) continue;
    if (cost > dear) break;
    const mine = [...of.get(from)],
      keeps = mine.filter((t) => !t.v.includes(to));
    // Nothing may turn over, or become a splinter that wasn't one.
    const bad = keeps.some((t) => {
      const n = normal(t.v.map((i) => (i === from ? to : i))),
        l = Math.hypot(...n);
      return l < 1e-5 || dot(n, t.n) < 0.55 * l;
    });
    if (bad) continue;
    const there = of.get(to);
    // The same triangle twice, once from each side of a fold, is nothing.
    for (const t of mine) {
      if (t.v.includes(to)) {
        live.delete(t);
        for (const i of t.v) of.get(i).delete(t);
        continue;
      }
      t.v = t.v.map((i) => (i === from ? to : i));
      const n = normal(t.v),
        l = Math.hypot(...n);
      t.n = n.map((c) => c / l);
      there.add(t);
    }
    of.delete(from);
    add(quad(to), quad(from));
    age.set(to, (age.get(to) ?? 0) + 1);
    const near = new Set();
    for (const t of there) for (const i of t.v) if (i !== to) near.add(i);
    for (const i of near) weigh(to, i);
  }
  return [...live];
}
