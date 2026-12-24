// Tileable value noise. Sample in texture space so a wall keeps the same
// chips and mineral stains through every camera move.
export function field(u: number, v: number, sx: number, sy: number, seed = 0) {
  const x = u * sx,
    y = v * sy,
    i = Math.floor(x),
    j = Math.floor(y);
  const dot = (di: number, dj: number) => {
    const a = (i + di + sx) % sx,
      b = (j + dj + sy) % sy;
    let v = Math.imul(a + seed, 0x1f1f1f1f) ^ Math.imul(b + seed, 0xd1a8f7);
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const f = x - i,
    g = y - j,
    t = f * f * (3 - 2 * f),
    s = g * g * (3 - 2 * g);
  return ((1 - t) * dot(0, 0) + t * dot(1, 0)) * (1 - s) + ((1 - t) * dot(0, 1) + t * dot(1, 1)) * s;
}

export function worn(c: CanvasRenderingContext2D, amount: number, seed: number) {
  const { width: w, height: h } = c.canvas,
    p = c.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const base =
        field(u, v, 4, 4, seed) * 0.54 + field(u, v, 11, 9, seed) * 0.27 + field(u, v, 29, 24, seed) * 0.19;
      const fleck = field(u, v, 66, 50, seed + 1);
      const offset = amount * (base - 0.51 + (fleck - 0.5) * 0.24 - (base + 0.4 * fleck < 0.459 ? 0.17 : 0));
      const k = (y * w + x) * 4;
      p.data[k] += offset * 1.08;
      p.data[k + 1] += offset;
      p.data[k + 2] += offset * 0.77;
    }
  c.putImageData(p, 0, 0);
}
