/**
 * What made the hills: the main drum of the great carding engine, on its axle still, a third of it under. Red wool was on it when it stopped.
 * One goes through it, between two spokes.
 */
import { beam, c, chance, dark, deco, iron, k, mix, old, shade, tau, tube, turned, type Coat, type Mason, type P } from './mill';

/** The one loud colour out here. The rags along the ways are torn from it. */
export const RED = 0xd8492e;
export const redWool: Coat = { tex: 'roving', tint: RED, solid: 'cloth', uv: 2.4 };

export const WHEEL = { x: 8, y: 14.84, z: -23.7, yaw: -0.175, lean: 0.06, inner: 12.08, rim: 13.56 };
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
  const N = 64,
    { inner: IN, rim: RIM } = WHEEL,
    bronze: Coat = { tex: 'iron', tint: 0xd4a06b, solid: false, cell: 99 },
    H = 4.6,
    shell: Coat = { ...old, tint: 0x443849, foot: 0, cell: 5 },
    cast: Coat = { ...dark, tint: 0x342e3a, cell: 4 },
    rnd = chance(m, WHEEL.x, 3, WHEEL.z),
    // Wound by hand at the end, and it has slipped: fatter on the south, hanging at the foot, and torn away up on the north side.
    thick = (i: number) => {
      const a = (i / N) * tau;
      return 2.32 + 0.39 * Math.sin(a + 0.4) + 0.18 * Math.sin(a * 5 + 1) + 0.1 * Math.sin(a * 11);
    },
    // The south-west opening lights the loose outer turns. Across the far cheek the
    // same fleece is in the shadow of the mill. Carry that transition over each fold.
    woolLight = (i: number, x: number, height: number) => {
      const a = i * tau / N, sun = Math.max(0, Math.cos(a - 0.91)) ** 3.6,
        lit = (0.29 + 1.04 * sun) * (1 - 0.35 * (x / H + 1)) * (0.72 + height * 0.33);
      return shade(0xff4523, lit);
    },
    torn = (i: number) => (i + N) % N >= N - 14 && (i + N) % N < N - 6;
  m.lamp(-1.2, 23.4, -9.4, 0xffd9a0, 14.8, 2.5);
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
      if (i !== 10 && i !== 54 && i !== 4) m.quad(p(-H, i, IN), p(H, i, IN), p(H, j, IN), p(-H, j, IN), shell);
      // A rusty rolled lip with paired brass heads where each spoke takes the rim.
      for (const s of [-1, 1]) {
        const x = s * (H + 0.31);
        const [a, b] = s < 0 ? [i, j] : [j, i];
        m.quad(p(x, a, IN + 0.03), p(x, b, IN + 0.03), p(x, b, IN + 0.18), p(x, a, IN + 0.18), bronze);
        if (i % 4 === 0 || i % 4 === 3)
          m.bar(p(x, i + 0.5, IN + 0.69), p(x + s * 0.17, i + 0.5, IN + 0.69), 0.164, bronze, 6, 0.134);
      }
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
        rows: [number, number][] = [[-H - 0.25, 0], [-H - 0.22, 0.58], [-H + 0.05, 0.86], [-H + 0.78, 1], [-2, 0.94], [-1.32, 1.04], [1.64, 1], [2.3, 0.91], [H - 0.75, 1], [H + 0.05, 0.76], [H + 0.25, 0]],
        [u0, u1] = [(i / N) * 41, (j / N) * 41];
      // Count the folds in the length of cloth. Width and circumference take the same size stitch.
      let v = 0;
      for (let s = 1; s < rows.length; s++) {
        const [x0, k0] = rows[s - 1], [x1, k1] = rows[s],
          next = v + Math.hypot(x1 - x0, (k1 - k0) * 2.32) / 2.4;
        m.quad(p(x0, j, RIM + b * k0), p(x1, j, RIM + b * k1), p(x1, i, RIM + a * k1), p(x0, i, RIM + a * k0),
          { ...redWool, tint: 0xffffff, cell: 99 }, [[u1, v], [u1, next], [u0, next], [u0, v]],
          { tint: [woolLight(j, x0, k0), woolLight(j, x1, k1), woolLight(i, x1, k1), woolLight(i, x0, k0)] });
        v = next;
      }
    }
    // The outer turns have slipped towards the near cheek. A few snagged on a rivet and parted.
    for (const [start, stop, depth, width] of [[-0.51, 1.52, 0.53, 0.23], [0.14, 2.04, 0.92, 0.16], [0.53, 1.75, 1.27, 0.21], [-2.38, -1.46, 0.72, 0.19]] as const) {
      const n = Math.ceil((stop - start) * 14),
        points = Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n, a = mix(start, stop, t), sag = Math.sin(t * Math.PI);
          return p(-H - 0.14 - 0.22 * sag, a * N / tau, RIM + depth + 0.24 * Math.sin(7 * a + depth * 4) - 0.24 * sag);
        });
      tube(m, points, (t) => width * (0.77 + 0.23 * Math.sin(18 * t + depth)), { ...redWool, solid: false, tint: depth > 1 ? 0xec6540 : 0xb73926 }, { n: 7 });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i < 8 ? 1 : -1) * (1.43 + rnd() * 0.6),
        [x, y, z] = p(-H - 0.21, a * N / tau, RIM + 0.32 + rnd()),
        drop = 0.6 + 1.84 * rnd();
      tube(m, [[x, y, z], [x - 0.19, y - drop * 0.48, z + 0.14], [x - 0.15, y - drop, z - 0.12]], (t) => 0.16 - 0.14 * t, { ...redWool, solid: false }, { n: 5 });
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
        tube(m, [0, 0.13, 0.28, 0.44, 0.6, 0.76, 0.91, 1].map(at), (t) => 0.8 - 0.45 * Math.sin(t * Math.PI) ** 0.7, { ...iron, tint: 0x221e2b, solid: 'metal' }, { n: 8, caps: false });
      }
    // A cast boss at each end of the axle. The bearing rests on a saddle over the truss.
    c.tilted(m, 0, 0, 0, 0, 0, -Math.PI / 2, () => {
      turned(m, 0, -8.1, 0, [[0, 0.77], [16.2, 0.77]], 18, cast);
      for (const s of [-1, 1]) {
        const boss: [number, number][] = [[3.26, 1.36], [3.8, 2.54], [5.26, 2.54], [5.6, 2.28], [5.84, 1.56]];
        turned(m, 0, 0, 0, (s < 0 ? boss.reverse() : boss).map(([h, r]) => [s * h, r]), 28, cast);
        turned(m, 0, s * 6.94, 0, [[-0.66, 1.41], [-0.5, 1.82], [0.5, 1.82], [0.66, 1.41]], 26, { ...cast, tint: 0x92675a });
        turned(m, 0, s * 7.6, 0, [[-s * 0.08, 1.3], [s * 0.08, 1.3], [s * 0.08, 0.78]], 24, bronze, { caps: false, inner: s < 0 });
        for (let i = 0; i < 10; i++) {
          const a = tau * i / 10, x = Math.sin(a) * 1.04, z = Math.cos(a) * 1.04;
          m.bar([x, s * 7.64, z], [x, s * 7.8, z], 0.12, dark, 6);
        }
      }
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
      m.box(X, -1.24, 0, 1.68, 0.59, 4.4, cast);
      for (const e of [-1, 1]) {
        beam(m, [X, -1.01, e * 2], [X, -0.22, e * 1.62], 0.92, 0.34, cast);
        beam(m, [X, low + 2.5, far[e > 0 ? 1 : 0]], [X, top - deep, far[e > 0 ? 1 : 0] - e * 4.4], 0.42, 0.4, cast);
      }
      k.cap(m, X, 1.71, 0, 1.27, 1.7, 0.45);
    }
    // Workers on the stripped part of the drum, the last one pressing into the wool.
    for (const [a, R] of [[-1.17, 1.5], [-0.82, 1.9], [0.84, 1.7]] as const) {
      const r = (a < 0 ? RIM : RIM + 2.42) + R,
        [y, z] = [r * Math.cos(a), r * Math.sin(a)];
      k.roller(m, 0, y, z, R * 2, 2 * H, { stand: false });
      for (const s of [-1, 1]) beam(m, [s * (H + 0.5), y, z], [s * (H + 0.5), (IN - 0.2) * Math.cos(a), (IN - 0.2) * Math.sin(a)], 0.24, 0.6, deco(cast));
      c.lie(m, 0, z, 2 * H - 0.6, R * 1.7, 4, 3, (u, v) => y + R * Math.sqrt(1 - (v * 0.85) ** 2) + 0.4 * (1 - v * v) * (1 - u ** 4) - 0.05, { ...k.floor });
    }
    // Forty years on top of it.
    const n = 16,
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
