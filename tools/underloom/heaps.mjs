// For loose.mjs and anatomy/far.mjs: which triangles hold together.
/** The longest side of a triangle of nine numbers. */
export const long = (t) => Math.max(Math.hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]), Math.hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]), Math.hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5]));

/** Triangles (nine numbers and a name) in heaps that touch: all that share a cell, or have cells side by side. */
export function heaps(tris, cell) {
  const up = Int32Array.from(tris, (_, i) => i),
    top = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    grid = new Map(),
    key = (x, y, z) => (x + 8192) * 268435456 + (y + 8192) * 16384 + z + 8192;
  tris.forEach((t, i) => {
    const n = Math.ceil((long(t) / cell) * 1.5) + 1;
    let last = 0;
    for (let u = 0; u <= n; u++)
      for (let v = 0; u + v <= n; v++) {
        const w = n - u - v,
          c = (k) => Math.floor((t[k] * u + t[k + 3] * v + t[k + 6] * w) / n / cell),
          k = key(c(0), c(1), c(2));
        if (k === last) continue;
        last = k;
        const o = grid.get(k);
        if (o === undefined) grid.set(k, i);
        else up[top(i)] = top(o);
      }
  });
  for (const [k, i] of grid)
    for (const d of [268435456, 16384, 1]) {
      const o = grid.get(k + d);
      if (o !== undefined) up[top(i)] = top(o);
    }
  const out = new Map();
  tris.forEach((t, i) => {
    const r = top(i);
    if (!out.has(r)) out.set(r, { list: [], flat: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], of: new Set() });
    const q = out.get(r);
    q.list.push(t);
    q.of.add(t[9]);
    q.flat += Math.max(0, ((t[5] - t[2]) * (t[6] - t[0]) - (t[3] - t[0]) * (t[8] - t[2])) / 2);
    for (let j = 0; j < 9; j++) (q.lo[j % 3] = Math.min(q.lo[j % 3], t[j])), (q.hi[j % 3] = Math.max(q.hi[j % 3], t[j]));
  });
  return [...out.values()].sort((a, b) => b.list.length - a.list.length);
}
