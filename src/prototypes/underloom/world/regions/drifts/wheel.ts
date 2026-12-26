/**
 * What made the hills: the main drum of the great carding engine, on its axle still, a third of it under. Red wool was on it when it stopped.
 * One goes through it, between two spokes.
 */
import { beam, c, chance, dark, deco, iron, k, mix, old, tau, tube, turned, type Coat, type Mason, type P } from './mill';

/** The one loud colour out here. The rags along the ways are torn from it. */
export const RED = 0xd8492e;
export const redWool: Coat = { tex: 'roving', tint: RED, solid: 'cloth', uv: 2.4 };

export const WHEEL = { x: 8, y: 13.6, z: -25, yaw: -0.175, lean: 0.06, R: 14 };
/** From the wheel's own space (x along its axle, a and r round it) into the room's. */
export const onWheel = (x: number, a: number, r: number): P => {
  const { yaw, lean } = WHEEL,
    y0 = r * Math.cos(a),
    z0 = r * Math.sin(a),
    x1 = x * Math.cos(lean) - y0 * Math.sin(lean),
    y1 = x * Math.sin(lean) + y0 * Math.cos(lean);
  return [WHEEL.x + x1 * Math.cos(yaw) + z0 * Math.sin(yaw), WHEEL.y + y1, WHEEL.z - x1 * Math.sin(yaw) + z0 * Math.cos(yaw)];
};

export function wheel(m: Mason) {
  const N = 32,
    IN = 11.3,
    RIM = 12.2,
    H = 4.6,
    shell: Coat = { ...old, tint: 0x6e6064, foot: 0, cell: 5 },
    cast: Coat = { ...dark, tint: 0x5f5a68, cell: 4 },
    rnd = chance(m, WHEEL.x, 3, WHEEL.z),
    // Wound by hand at the end, and it has slipped: fatter on the south, hanging at the foot, and torn away up on the north side.
    thick = (i: number) => {
      const a = (i / N) * tau;
      return 1.55 + 0.35 * Math.sin(a + 0.4) + 0.16 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 11);
    },
    torn = (i: number) => (i + N) % N >= N - 7 && (i + N) % N < N - 3;
  c.tilted(m, WHEEL.x, WHEEL.y, WHEEL.z, WHEEL.yaw, 0, WHEEL.lean, () => {
    // Nothing of it reaches down through the mill's floor.
    const low = -WHEEL.y + 0.5,
      p = (x: number, i: number, r: number): P => {
        const a = (i / N) * tau;
        return [x, Math.max(low, r * Math.cos(a)), r * Math.sin(a)];
      },
      under = (i: number) => IN * Math.cos((i / N) * tau) < low && IN * Math.cos(((i + 1) / N) * tau) < low;
    for (let i = 0; i < N; i++) {
      if (under(i)) continue;
      const j = i + 1;
      // The drum: staves inside, one gone here and there, and two iron rims.
      if (i !== 5 && i !== 27 && i !== 2) m.quad(p(-H, i, IN), p(H, i, IN), p(H, j, IN), p(-H, j, IN), shell);
      m.quad(p(-H - 0.3, i, IN - 0.25), p(-H - 0.3, j, IN - 0.25), p(-H - 0.3, j, RIM), p(-H - 0.3, i, RIM), cast);
      m.quad(p(H + 0.3, j, IN - 0.25), p(H + 0.3, i, IN - 0.25), p(H + 0.3, i, RIM), p(H + 0.3, j, RIM), cast);
      m.quad(p(-H - 0.3, i, IN - 0.25), p(-H + 0.3, i, IN - 0.25), p(-H + 0.3, j, IN - 0.25), p(-H - 0.3, j, IN - 0.25), cast);
      m.quad(p(H - 0.3, i, IN - 0.25), p(H + 0.3, i, IN - 0.25), p(H + 0.3, j, IN - 0.25), p(H - 0.3, j, IN - 0.25), cast);
      if (torn(i)) {
        m.quad(p(-H, j, RIM), p(H, j, RIM), p(H, i, RIM), p(-H, i, RIM), { ...shell, tint: 0x7d6e70 });
        continue;
      }
      // Wool, round over its edges.
      const [a, b] = [torn(i - 1) ? 0 : thick(i), torn(i + 1) ? 0 : thick(j)],
        rows: [number, number][] = [[-H - 0.25, 0], [-H - 0.05, 0.72], [-H + 0.75, 1], [H - 0.75, 1], [H + 0.05, 0.72], [H + 0.25, 0]],
        [u0, u1] = [(i / N) * 36, (j / N) * 36];
      for (let s = 1; s < rows.length; s++) {
        const [x0, k0] = rows[s - 1],
          [x1, k1] = rows[s],
          v = (q: number) => q * 0.62;
        m.quad(p(x0, j, RIM + b * k0), p(x1, j, RIM + b * k1), p(x1, i, RIM + a * k1), p(x0, i, RIM + a * k0), { ...redWool, cell: s === 3 ? 4 : 99 }, [[u1, v(s - 1)], [u1, v(s) + (s > 3 ? 3 : 0)], [u0, v(s) + (s > 3 ? 3 : 0)], [u0, v(s - 1)]]);
      }
    }
    // What has come loose of it.
    for (let i = 0; i < 16; i++) {
      const a = 0.9 + rnd() * 1.5,
        s = i % 3 ? -1 : 1,
        side = i % 2 ? 1 : -1;
      if (side < 0 && a < 1) continue;
      const r = RIM + 1.2,
        h = 1.2 + rnd() * 2.2;
      m.card(s * (H + 0.32 + rnd() * 0.1), r * Math.cos(a) - h * 0.7, side * r * Math.sin(a), 1.5 + rnd(), h, Math.PI / 2 + (rnd() - 0.5) * 0.3, { tex: 'wisps', tint: RED, cell: 99 });
    }
    // Spokes with a bend in them, as they were cast. A gap at the foot is the way through.
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++) {
        // The lowest two stand wide, for they are the gate.
        const a0 = Math.PI + ((i + 0.5) * Math.PI) / 4 + (i === 0 ? 0.17 : i === 7 ? -0.17 : 0),
          at = (t: number): P => {
            const r = 1.4 + (IN - 1.5) * t,
              a = a0 + 0.2 * Math.sin(t * Math.PI) * s;
            return [s * (H - 0.1), Math.max(low, r * Math.cos(a)), r * Math.sin(a)];
          };
        if (at(0.9)[1] <= low) continue;
        tube(m, [0, 0.25, 0.5, 0.75, 1].map(at), (t) => 0.42 - 0.17 * Math.sin(t * Math.PI) ** 2, { ...iron, tint: 0x6a6674, solid: 'metal' }, { n: 6, caps: false });
      }
    // Hub and axle.
    c.tilted(m, 0, 0, 0, 0, 0, -Math.PI / 2, () => {
      turned(m, 0, -H - 0.9, 0, [[0, 1.2], [0.25, 1.75], [1.4, 1.75], [1.7, 0.8], [2 * H + 0.1, 0.8], [2 * H + 0.4, 1.75], [2 * H + 1.55, 1.75], [2 * H + 1.8, 1.2]], 12, cast);
      turned(m, 0, -7.8, 0, [[0, 0.62], [15.6, 0.62]], 10, cast);
    });
    // The frame it hangs in: a bridge on each side, as high as the axle, and its feet out past the rim. Whoever walks through goes under the
    // whole of it, and nothing stands or leans between them and the way on.
    for (const s of [-1, 1]) {
      const X = s * 6.9,
        far = [-12.2, s < 0 ? 17 : 14.4],
        top = -1.1,
        deep = 1.7;
      for (const e of [0, deep]) beam(m, [X, top - 0.12 - e, far[0]], [X, top - 0.12 - e, far[1]], 0.5, 0.24, cast);
      const n = Math.round((far[1] - far[0]) / 1.9),
        on = (i: number, e: number): P => [X, top - 0.2 - e * (deep - 0.16), mix(far[0], far[1], i / n)];
      for (let i = 0; i < n; i++) beam(m, on(i, i % 2), on(i + 1, (i + 1) % 2), 0.1, 0.16, deco(iron));
      for (const z of far) {
        for (const e of [-0.4, 0.4]) beam(m, [X, top - 0.2, z + e], [X, low + 0.2, z + e * 1.5], 0.4, 0.16, cast);
        for (let i = 0; i < 7; i++) {
          const y = (t: number) => mix(top - 1.9, low + 0.4, t / 7);
          beam(m, [X, y(i), z + (i % 2 ? 0.45 : -0.45)], [X, y(i + 1), z + (i % 2 ? -0.45 : 0.45)], 0.08, 0.14, deco(iron));
        }
      }
      m.box(X, -1.1, 0, 0.9, 2.3, 2.4, cast);
      k.cap(m, X, 1.2, 0, 1.2, 2.6, 0.4);
    }
    // Workers, on its back.
    for (const [a, R] of [[-1.02, 1.5], [-0.42, 1.9], [0.72, 1.7]] as const) {
      const r = (a < 0 && a > -1.2 && a < -0.6 ? RIM : RIM + 1.7) + R,
        [y, z] = [r * Math.cos(a), r * Math.sin(a)];
      k.roller(m, 0, y, z, R * 2, 2 * H, { stand: false });
      for (const s of [-1, 1]) beam(m, [s * (H + 0.5), y, z], [s * (H + 0.5), (IN - 0.2) * Math.cos(a), (IN - 0.2) * Math.sin(a)], 0.24, 0.6, deco(cast));
      c.lie(m, 0, z, 2 * H - 0.6, R * 1.7, 4, 3, (u, v) => y + R * Math.sqrt(1 - (v * 0.85) ** 2) + 0.4 * (1 - v * v) * (1 - u ** 4) - 0.05, { ...k.floor });
    }
    // Forty years on top of it.
    const n = 8,
      span = [-0.2, 0.52];
    for (let i = 0; i < n; i++) {
      const at = (t: number, x: number): P => {
          const a = span[0] + (span[1] - span[0]) * t,
            f = (a / tau) * N,
            i0 = Math.floor(f),
            w = f - i0,
            r = RIM + thick(i0) * (1 - w) + thick(i0 + 1) * w - 0.12 + 0.75 * Math.sin(t * Math.PI) ** 0.6 * (1 - Math.abs(x) ** 3);
          return [x * (H + 0.1), r * Math.cos(a), r * Math.sin(a)];
        },
        xs = [-1, -0.62, 0, 0.62, 1];
      for (let j = 1; j < xs.length; j++) m.quad(at((i + 1) / n, xs[j - 1]), at((i + 1) / n, xs[j]), at(i / n, xs[j]), at(i / n, xs[j - 1]), { ...k.floor, cell: 99 });
    }
  });
}
