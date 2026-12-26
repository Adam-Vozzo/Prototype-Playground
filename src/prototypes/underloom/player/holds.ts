import type { Mason } from '../areas/mason';

/**
 * The mark on a wall that the Ladder Stitch climbs: a ladder stitch, saffron like all thread that can be used, tacked up the
 * face by whoever went first. On a face looking along +z from (x,y,z), `h` metres high, `w` wide. Both walls of a chimney get one.
 * What it says is true of every wall that doesn't shine: two of them up to four metres apart, or an inside corner, go up for
 * ever; one alone goes up five metres from the floor, hands on the edge included.
 */
export function laced(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; w?: number; every?: number } = {}) {
  const w = (o.w ?? 0.62) / 2,
    n = Math.max(1, Math.round(h / (o.every ?? 0.55))),
    step = h / n,
    t = 0.032;
  m.at(x, y, z, o.yaw ?? 0, () => {
    // A shake in every stitch, the same one each time the room is built.
    const off = (i: number) => 0.05 * Math.sin(i * 12.9898 + x * 3.1 + z * 1.7);
    const bar = (ax: number, ay: number, bx: number, by: number, dark = false) => {
      const l = Math.hypot(bx - ax, by - ay) || 1,
        k = dark ? t * 2.1 : t,
        px = (-(by - ay) / l) * k,
        py = ((bx - ax) / l) * k,
        d = dark ? 0.012 : 0.03;
      m.quad([ax - px, ay - py, d], [bx - px, by - py, d], [bx + px, by + py, d], [ax + px, ay + py, d], { tint: dark ? 0x2a2018 : 0xe9b44c, glow: dark ? 0 : 0.34, solid: false, cell: 99 });
    };
    for (let i = 0; i < n; i++) {
      const a = i * step + step * 0.5 + off(i),
        b = a + step * 0.12 + off(i + 7);
      for (const dark of [true, false]) {
        bar(-w, a, w, b, dark);
        // Under the cloth from one bar to the next, and out again on the other side.
        if (i < n - 1) {
          const s = i % 2 ? -1 : 1,
            from = s > 0 ? b : a;
          bar(s * w, from, s * w * 0.94, from + step * 0.42, dark);
        }
      }
    }
  });
}
