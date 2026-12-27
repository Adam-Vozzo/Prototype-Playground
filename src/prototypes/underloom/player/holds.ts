import type { Mason } from '../areas/mason';

/**
 * What is left of the lacing somebody once put up a wall to climb it by: a few stitches near the foot, a few near the top, one or two
 * hanging on between them, in old undyed thread. On a face looking along +z from (x,y,z), `h` metres high, `w` wide. Both walls of a
 * chimney get one. It is wear, not a sign: every wall that doesn't shine climbs just as well (two of them up to four metres apart, or an
 * inside corner, go up for ever; one alone goes up five metres from the floor, hands on the edge included), and whoever learns to look
 * for the marks stops looking at the walls. `whole`: every stitch still there, for the one place where it is learnt.
 */
export function laced(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; w?: number; every?: number; whole?: boolean } = {}) {
  const w = (o.w ?? 0.62) / 2,
    n = Math.max(1, Math.round(h / (o.every ?? 0.55))),
    step = h / n,
    t = o.whole ? 0.03 : 0.024;
  // As old as the wall. The same stitches are gone each time the room is built.
  const luck = (i: number) => (Math.abs(Math.sin(i * 78.233 + x * 12.9898 + y * 3.7 + z * 37.719) * 43758.5453) % 1),
    left = (i: number) => {
      if (o.whole) return true;
      const end = Math.min(i, n - 1 - i) * step;
      return luck(i) < (end < 1.6 ? 0.75 : end < 3 ? 0.35 : 0.1);
    };
  m.at(x, y, z, o.yaw ?? 0, () => {
    // A shake in every stitch.
    const off = (i: number) => 0.05 * Math.sin(i * 12.9898 + x * 3.1 + z * 1.7);
    const bar = (ax: number, ay: number, bx: number, by: number, dark = false) => {
      const l = Math.hypot(bx - ax, by - ay) || 1,
        k = dark ? t * 1.8 : t,
        px = (-(by - ay) / l) * k,
        py = ((bx - ax) / l) * k,
        d = dark ? 0.012 : 0.03;
      m.quad([ax - px, ay - py, d], [bx - px, by - py, d], [bx + px, by + py, d], [ax + px, ay + py, d], { tint: dark ? 0x2a2018 : 0x9a8a70, solid: false, cell: 99 });
    };
    for (let i = 0; i < n; i++) {
      if (!left(i)) continue;
      const a = i * step + step * 0.5 + off(i),
        b = a + step * 0.12 + off(i + 7);
      for (const dark of [true, false]) {
        bar(-w, a, w, b, dark);
        // Under the cloth from one bar to the next, and out again on the other side.
        if (i < n - 1 && left(i + 1)) {
          const s = i % 2 ? -1 : 1,
            from = s > 0 ? b : a;
          bar(s * w, from, s * w * 0.94, from + step * 0.42, dark);
        }
      }
    }
  });
}
