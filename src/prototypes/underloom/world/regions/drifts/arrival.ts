/** The way in: the gate the wool came by, and the field one comes out over. One move, tight and then wide. */
import type { Shape } from '../../types';
import {
  after, along, beam, boards, breach, c, chance, chill, column, dark, deco, flight, gallery, girder, hump, iron, k, land, lip, mix, old, portal, pressed, rags, ruin, smooth, swell, track, tube, turned, wall,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { bench, boots, cart, fallen, hooves, lodged, mitts, scales, skep, sprouts, swept, tram } from './dress';
import { onWheel, redWool, wheel, WHEEL } from './wheel';

/** Wind-made waves across x: a long back to the east, where it comes from, and a short steep face to the sun. 0..1. */
const sea = (x: number, z: number, size: number) => {
  const q = x / size + 0.6 * Math.sin(z / 21 + 1) + 0.12 * Math.sin(z / 8 + x / 31),
    t = q - Math.floor(q),
    y = t < 0.36 ? t / 0.36 : (1 - t) / 0.64;
  return y * y * (3 - 2 * y);
};

/* ---------- Lint Gate ---------- */
/** A comb as wide as an arch, points down: how you shut a mill against wool. Runs along x, its back at y. */
function portcullis(m: Mason, x: number, y: number, z: number, w: number, teeth: number) {
  m.box(x, y, z, w, 0.5, 0.36, { ...dark, solid: 'metal' });
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + ((i + 0.5) / n) * w,
      bent = i % 9 === 4;
    m.bar([u, y + 0.1, z], [u + (bent ? 0.2 : 0), y - teeth * (bent ? 0.7 : 1), z + (bent ? 0.2 : 0)], 0.045, deco({ ...iron, tint: 0xb0aab6 }), 4, 0.015);
  }
}
/** The weighing beam above the receiving floor. The gate shut with the last bale still on the hook. */
function weighbridge(m: Mason) {
  const brass: Coat = { tex: 'iron', tint: 0xe6ab6e, solid: false },
    rope: Coat = { tex: 'twist', tint: 0xc2a573, solid: false };
  m.at(-6.2, 0, -4.4, 0, () => {
    for (const s of [-1, 1]) {
      beam(m, [s * 3, 3.26, 0], [s * 1.43, 4.87, 0], 0.29, 0.31, old);
      for (const y of [0, 3.12, 4.45]) m.box(s * 3, y, 0, 0.63, 0.28, 0.63, iron, 'b');
      m.box(s * 3, 0.26, 0, 0.65, 0.056, 0.65, brass);
      m.box(0, 3.81, s * 0.27, 0.32, 1.49, 0.08, dark);
    }
    m.box(0, 5.24, 0, 0.48, 0.09, 0.69, dark);
    c.tilted(m, 0, 4.04, 0, 0, Math.PI / 2, 0, () => {
      turned(m, 0, -0.25, 0, [[0, 0.46], [0.08, 0.46], [0.14, 0.34], [0.36, 0.34], [0.42, 0.46], [0.5, 0.46]], 18, brass);
      turned(m, 0, -0.39, 0, [[0, 0.134], [0.78, 0.134]], 9, brass);
    });
    m.bar([-0.36, 4.06, 0], [-0.36, 3.21, 0], 0.07, rope, 7);
    m.bar([0.36, 4.08, 0], [2.96, 1.54, 0], 0.053, rope, 7);
    m.box(2.8, 1.36, 0, 0.19, 0.41, 0.31, dark);
    m.at(-0.36, 0, 0, -0.19, () => {
      turned(m, 0, 2.91, 0, [[0, 0.18], [0.3, 0.18], [0.4, 0.08]], 9, brass);
      m.box(0, 0.56, 0, 2.82, 0.15, 1.83, old);
      k.bale(m, 0, 0.71, 0, 2.38, 1.43, 1.54, { tint: 0xd8c7b5, ties: 3 });
      for (const x of [-0.97, 0.97]) {
        m.box(x, 0.47, 0, 0.15, 0.1, 1.99, iron);
        for (const z of [-0.94, 0.94])
          tube(m, [[x, 0.54, z], [x, 1.74, z], [x * 0.92, 2.21, z * 0.88], [0, 3.03, 0]], 0.048, rope, { n: 6 });
      }
    });
  });
  m.lamp(-7.1, 3.28, -6.32, 0xffd798, 7.6, 2.14);
}

/** The gate: green stops and white starts. Low and dark, and then a hole that the wind has bored through forty years of lint, with a bend in it. */
const lintgate: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const still = after(r),
    damp: Coat = { tex: 'slab', tint: 0x74805e, solid: 'stone', foot: 0.55 },
    moss: Coat = { tex: 'slab', tint: 0x7f8a66, solid: 'stone', foot: 0.35 },
    mine: Coat = { ...wall, tint: 0xa9958c },
    LOW = 5.6,
    [WEST, SOUTH] = [-17.34, 10.06],
    ARCH = { z: 4, w: 5, h: 4.6 };

  // From outside: a gatehouse with everything still on it, and the whitest roof on this side of the mill.
  for (const s of ['n', 'e', 's', 'w'] as const) ruin(m, r, s, { top: () => 12.4, hole: { y: 7.6, w: 2, h: 2.6 }, wool: 0, rough: 0, piers: -0.4 });
  m.box(0, 7.3, 0, 34.8, 0.2, 34.8, { ...dark, tint: 0x2c2832, cell: 12 }, 'nsew');
  for (const [x, z, yaw] of [[17.62, 8, Math.PI / 2], [17.62, -8, Math.PI / 2], [-17.62, 8, -Math.PI / 2]] as const)
    m.at(x, 0, z, yaw, () => m.quad([-1.4, 7.4, 0], [1.4, 7.4, 0], [1.4, 10.4, 0], [-1.4, 10.4, 0], { tex: 'frostpane', tint: 0xffb868, glow: 0.9, solid: false, cell: 9 }, [[0, 0], [2, 0], [2, 2], [0, 2]]));
  m.at(0, 0, 0, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      // Steep, and hanging over; white from end to end, with slates showing where it has slid.
      const p: P[] = [[-18, 11.9, s * 18.6], [18, 11.9, s * 18.6], [18, 23.4, 0], [-18, 23.4, 0]];
      m.quad(...((s > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P, P, P, P]), { ...k.floor, cell: 6 });
      m.quad(...((s > 0 ? [p[1], p[0], p[3], p[2]] : p).map(([x, y, z]): P => [x, y - 0.3, z]) as [P, P, P, P]), { ...old, cell: 9 });
      const e: P[] = [[-18, 11.6, s * 18.6], [18, 11.6, s * 18.6], [18, 11.9, s * 18.6], [-18, 11.9, s * 18.6]];
      m.quad(...((s > 0 ? e : [e[1], e[0], e[3], e[2]]) as [P, P, P, P]), { ...k.floor, cell: 9 });
    }
    for (const s of [-1, 1]) {
      const t: P[] = [[s * 17.8, 12, 18], [s * 17.8, 12, -18], [s * 17.8, 23.2, 0]];
      m.tri(...((s > 0 ? t : [t[1], t[0], t[2]]) as [P, P, P]), { ...mine, cell: 6 });
    }
  });
  k.chimney(m, -3.4, 21, 8.6, 2.2, 6, { pots: 2 });

  // The yard side is still a cellar of the Thrums: their floor, their damp, their green lamps, and a ceiling one could hit with a hat.
  m.quad([WEST, 0, SOUTH], [0.92, 0, SOUTH], [0.92, 0, -17.4], [WEST, 0, -17.4], moss);
  // A skin of slabs over the brick, round the two doors.
  for (const [side, from, to] of [['w', -SOUTH, 17.4], ['n', WEST, -0.9]] as const)
    along(m, r, side, () => {
      const d = r.doors[side === 'w' ? 'dr-wool' : 'dr-road'],
        u = side === 'w' ? -d.at[2] : d.at[0],
        flat = (a: number, b: number, lo: number, hi: number) => m.quad([a, lo, 0.06], [b, lo, 0.06], [b, hi, 0.06], [a, hi, 0.06], damp);
      flat(from, u - d.wide / 2, 0, LOW);
      flat(u + d.wide / 2, to, 0, LOW);
      flat(u - d.wide / 2, u + d.wide / 2, d.at[1] + d.high, LOW);
    });
  m.box((WEST - 0.9) / 2, 0, SOUTH + 0.3, -0.9 - WEST, LOW + 0.3, 0.6, damp, 'bew');
  m.quad([WEST, LOW, -17.4], [-0.9, LOW, -17.4], [-0.9, LOW, SOUTH], [WEST, LOW, SOUTH], { tex: 'plank', tint: 0x4c463e, solid: 'wood', cell: 3 });
  c.joists(m, [WEST + 0.8, LOW + 0.02, -17.3], [-1.6, LOW + 0.02, -17.3], 27.2, { tex: 'plank', tint: 0x5a5046 }, { every: 2.7, h: 0.42, w: 0.3 });
  beam(m, [WEST, LOW - 0.58, -4.4], [-0.9, LOW - 0.58, -4.4], 0.42, 0.44, { ...old, tint: 0x5f554a });
  for (const [x, z] of [[-9.2, -4.4], [-3.2, -4.4]] as const) c.pillar(m, x, 0, z, 0.5, LOW - 0.8, { ...old, tint: 0x6a5f52 }, { n: 4 });
  weighbridge(m);
  // Runners have worn pale along the old scales road. Their ends disappear under the threshold.
  for (const z of [3.38, 4.62]) {
    const line = c.spline([[-17.3, 0.015, z - 4.9], [-14.2, 0.015, z - 4.9], [-9.8, 0.015, z - 1.6], [-5.6, 0.015, z], [-1.24, 0.015, z]], 18);
    tube(m, line, 0.05, deco({ ...iron, tint: 0xb7a07b }), { n: 6 });
  }
  for (const [x, z] of [[-1.1, 1.1], [-1.1, 6.88]] as const) {
    m.box(x, 0, z, 0.68, 5.58, 0.77, mine, 'b');
    m.box(x, 0, z, 0.97, 0.86, 0.94, dark, 'b');
    for (const y of [0.77, 3.42, 5]) m.box(x, y, z, 0.87, 0.16, 0.98, iron);
  }
  c.roots(m, -16.6, LOW - 0.1, -16.4, { n: 5, reach: 4, drop: 4.4, r: 0.24, yaw: 0.8, fan: 1.3, tint: 0x9a8a62 });
  c.roots(m, -9.6, LOW - 0.1, -17, { n: 4, reach: 3, drop: 3.4, r: 0.16, yaw: 0.2, fan: 1.6, tint: 0x9a8a62 });
  // Two of the roots have been as far as the line, and thought better of it.
  for (const pts of [[[-17, 0.1, -9], [-11, 0.16, -4.6], [-6.4, 0.1, -0.6], [-2.2, 0.06, 2.6]], [[-9.4, 0.1, -17], [-7, 0.14, -9.4], [-4.4, 0.1, -3], [-1.6, 0.05, 1.6]]] as P[][])
    tube(m, c.spline(pts, 10), (t) => 0.17 - 0.12 * t, { tex: 'twist', tint: 0x7d7055, solid: false }, { n: 5 });

  // The mill's outer wall, and the arch in it with its comb up.
  m.at(0, 0, ARCH.z, Math.PI / 2, () => {
    c.archway(m, 0, 0, 0, 26.8, 7.4, ARCH.w, ARCH.h, 1.8, mine, { ring: { ...mine, tint: 0xcabdb6 }, stones: 11 });
    portcullis(m, 0, ARCH.h - 0.15, -0.2, ARCH.w, 1.15);
  });
  m.box(0, 0, -13.4, 1.8, 7.4, 8, mine, 'bt');
  // The line.
  m.box(-1.15, 0, ARCH.z, 0.16, 0.03, ARCH.w + 0.6, deco({ tex: 'iron', tint: 0xf0c860 }));

  // The bore. Its middle, how wide and how high, from the arch to the door.
  const mid = c.spline([[0.9, 0, 4], [4, 0, 6], [7.6, 0, 7.2], [11, 0, 5.4], [13.6, 0, 2.2], [17.4, 0, 0.3]], 40),
    door = r.doors['dr-1'],
    way = track(mid.map(([x, , z]): P => [x, 0.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 0.9) / 16.5))) + 0.03, z]), 1.5),
    wave = swell(r),
    ground: Ground = pressed((x, z) => 0.1 + 0.5 * smooth(1, 2.8, way.at(x, z).off) * smooth(1, 3, x) + 0.06 * wave(x, z, 3), [way], 1.4),
    N = 40,
    A = 18,
    at = (i: number, j: number): P => {
      const t = i / N,
        q = mid[i],
        // A section at fixed x cannot turn back through its neighbour at the inside of the bend.
        end = smooth(0.86, 1, t),
        rough = Math.sin(t * Math.PI) ** 0.5,
        half = mix(mix(2.75, 2.22, smooth(0, 0.45, t)) + 1.52 * Math.sin(Math.PI * smooth(0.5, 0.99, t)) ** 2, door.wide / 2 + 0.6, end),
        high = mix(mix(4.75, 3.5, smooth(0, 0.4, t)) + 0.5 * rough * Math.sin(t * 9), door.high + 0.7, end),
        a = Math.PI * (j / A),
        // Undercut at the foot, round overhead, and scoured in long shallow flutes.
        c0 = Math.cos(a),
        s0 = Math.sin(a),
        flute = rough * (0.16 * Math.sin(s0 * 9 + t * 7) + 0.14 * Math.sin(t * 23 + j)),
        u = Math.sign(c0) * Math.abs(c0) ** 0.62 * (half + flute + 0.35 * rough * Math.max(0, 1 - s0 * 2)),
        y = s0 ** 0.8 * (high + flute * 0.6) - 0.12;
      return [q[0], y, q[2] + u];
    },
    face = (i: number, j: number): P => {
      const [a, b, e, f] = [at(Math.max(0, i - 1), j), at(Math.min(N, i + 1), j), at(i, Math.max(0, j - 1)), at(i, Math.min(A, j + 1))],
        [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [f[0] - e[0], f[1] - e[1], f[2] - e[2]]],
        n = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]],
        l = Math.hypot(n[0], n[1], n[2]) || 1;
      return [n[0] / l, n[1] / l, n[2] / l];
    };
  land(m, r, ground, { x: [0.92, 17.4], z: [-2.4, 11], step: 0.95, coat: (x, z) => (way.at(x, z).off < 5.6 ? k.floor : null) });
  for (let i = 0; i < N; i++)
    for (let j = 0; j < A; j++) {
      const side = j < 7 || j > 10,
        run = (q: number) => q * 0.54,
        up = (q: number) => at(i, q)[1] / 1.7,
        // Laid down winter by winter, and older below.
        bed = Math.min(j, A - 1 - j);
      m.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), { tex: 'lint', tint: side ? [0xc6c1d8, 0xd3cee0, 0xdad5e6, 0xe4e0ec, 0xe2deea, 0xeae7f0, 0xeeebf4][bed] : 0xeeebf4, solid: 'earth', cell: 99 },
        side ? [[run(i) / 2.4, up(j)], [run(i) / 2.4, up(j + 1)], [run(i + 1) / 2.4, up(j + 1)], [run(i + 1) / 2.4, up(j)]] : [[i / 5, j / 3], [i / 5, (j + 1) / 3], [(i + 1) / 5, (j + 1) / 3], [(i + 1) / 5, j / 3]],
        { nor: [face(i, j), face(i, j + 1), face(i + 1, j + 1), face(i + 1, j)] });
    }
  // A tongue of it through the arch, and no further than the line.
  const lip = c.spline([[1.5, 0.05, 1.1], [0.6, 0.1, 1.42], [-0.9, 0.05, 1.7], [-1.9, 0.03, 2.9], [-1.5, 0.04, 4.2], [-2.7, 0.03, 5.2], [-1.2, 0.04, 6.2], [0.6, 0.1, 6.58], [1.5, 0.05, 6.9]], 18) as P[];
  for (let i = 1; i < lip.length; i++) m.tri([1.2, 0.17, 4], lip[i - 1], lip[i], { ...k.floor, cell: 99, solid: false });
  k.dune(m, -1.56, 0, 2.27, 4.65, 1.75, 0.42, { yaw: 0.48 });
  k.dune(m, -1.4, 0, 5.84, 5.46, 1.58, 0.29, { yaw: -0.21 });
  // What went in and stayed in: it looks out of the walls.
  const inWall = (t: number, j: number, out = 0): [P, number] => {
    const [i, p] = [Math.round(t * N), at(Math.round(t * N), j)],
      n = face(i, j);
    return [[p[0] + n[0] * out, p[1], p[2] + n[2] * out], Math.atan2(n[0], n[2])];
  };
  {
    // A shelf of harder fleece over the skep. The wind hollowed out the softer layers below.
    const seam = Array.from({ length: 19 }, (_, n): P => {
      const i = n + 4, [x, , z] = at(i, 3);
      return [x, 2.02 + 0.12 * Math.sin(n * 0.57), z + 0.07 - 0.4 * Math.sin(Math.PI * n / 18)];
    });
    tube(m, seam, (t) => 0.05 + 0.41 * Math.sin(Math.PI * t), { ...k.floor, tint: 0xd7d3e9, solid: false }, { n: 11 });
    const [p, yaw] = inWall(0.31, 1, -0.18);
    skep(m, p[0], 0.31, p[2], yaw + 0.4, true);
    for (const [t, j, y] of [[0.58, 17, 0.3], [0.8, 2, 0.7]] as const) {
      const [q, turn] = inWall(t, j, -0.45);
      c.tilted(m, q[0], y, q[2], turn + 0.3, 0.22, 0.16, () => k.bale(m, 0, 0, 0, 1.7, 1.05, 1.6, { tint: 0xf4ecdc }));
    }
    // Somebody keeps a lamp at the bend, or nobody would find it.
    const [l, look] = inWall(0.49, 4, 0.04);
    k.light(m, r, l[0], 2.3, l[2], { kind: 'wall', yaw: look, reach: 9, power: 2 });
  }
  // The red end of something, that the wind has brought in from the other side.
  const red = c.spline([[17.5, 0, -0.5], [15.4, 0, 0.2], [14.4, 0, 2], [12.9, 0, 2.6], [11.6, 0, 4.8], [9.6, 0, 5.6], [8.6, 0, 7], [6.8, 0, 6.6]] as P[], 56).map(([x, , z]): P => [x, ground(x, z) + 0.07, z]);
  tube(m, red, (t) => mix(0.085, 0.03, t), redWool, { n: 5 });
  for (const t of [0.05, 0.16, 0.3, 0.44, 0.62, 0.78]) {
    const i = Math.round(t * N);
    for (const j of [5, 7, 9, 11]) {
      const p = at(i, j), q = at(i, j + 2);
      k.cornice(m, p, q, { h: 0.42 + 0.21 * Math.sin(j + 13 * t) });
    }
  }
  // Day at the far end, on snow; and what of it comes through the arch.
  m.lamp(16.9, 1.4, 0.4, 0xffeedd, 10, 1.5);
  m.lamp(12.6, 2, 3.4, 0xc4ccff, 9, 1);
  m.lamp(5, 2.2, 6.2, 0xb4bdf4, 9, 0.9);
  m.lamp(-0.2, 2.4, 4, 0xccd0fa, 10, 1.7);

  // Wool in, wool out, forty years of chalk: the tally on the wall by the lift.
  for (let i = 0; i < 26; i++) m.box(WEST + 0.03, 1.5 + 0.9 * (i % 3), 2.6 + Math.floor(i / 3) * 0.34 + (i % 3) * 0.05, 0.02, 0.62, 0.05, { tex: 'plain', tint: 0xe4e0cc, solid: false });
  // Everybody who worked here put a coat on at the line and took it off again. Some are still out.
  k.hooks(m, [-6.4, 2.3, SOUTH], [-13.4, 2.3, SOUTH], { size: 0.85 });
  bench(m, [-12.8, 0, SOUTH - 0.5], [-7.2, 0, SOUTH - 0.5]);
  boots(m, [-7.4, 0, SOUTH - 0.42], [-12.6, 0, SOUTH - 0.42], 5);
  // The gatekeeper's window. The light is on, whoever comes.
  m.at(-3.4, 0, SOUTH - 0.02, Math.PI, () => {
    m.box(0, 1.05, 0.08, 2.5, 0.12, 0.5, { ...old, tint: 0xa08c74 });
    for (const s of [-1, 1]) m.box(s * 1.08, 1.17, 0.05, 0.16, 1.7, 0.16, deco(old));
    m.box(0, 2.8, 0.05, 2.32, 0.18, 0.2, deco(old));
    m.quad([-1, 1.17, 0.02], [1, 1.17, 0.02], [1, 2.8, 0.02], [-1, 2.8, 0.02], { tex: 'frostpane', tint: 0xffc070, glow: 1, solid: false, cell: 3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    m.lamp(0, 1.9, 1.4, 0xffb060, 9, 2.4);
    r.halo(0, 2, 0.3, 0xffa850, 1.7, 0.6);
  });
  scales(m, -14.6, 0, 7.4, 0.9);
  skep(m, -12.4, 0, -6.6, 0.8, false);
  // Wray's wool, waiting for a day without wind.
  for (const [x, y, z, w, h, d, yaw] of [[-15.8, 0, -7.4, 2.4, 1.4, 2, 0.1], [-15.6, 1.4, -7.5, 2, 1.2, 1.7, -0.15], [-15.9, 0, -10, 2.2, 1.3, 1.9, 0.3], [-13.4, 0, -9.2, 1.9, 1.1, 1.6, -0.5]] as const) k.bale(m, x, y, z, w, h, d, { yaw });
  portal(m, r, 'dr-1', { lamp: false });
  portal(m, r, 'dr-road', { lamp: false });
  portal(m, r, 'dr-wool', { tint: 0x7a6a5a });
  k.light(m, r, -9.4, LOW, -10.4, { drop: 1.9, color: 0xa9d08a, reach: 10, power: 1.35 });
  k.light(m, r, -10.6, LOW, 2.4, { drop: 1.9, color: 0xa9d08a, reach: 13, power: 2 });
  // The cold begins at the line, and the wind meets one in the bore. The last fire is on this side of it.
  if (!still) {
    m.zone('cold', 9, 0, 3, 17, 7, 16, { force: 0.35 });
    m.zone('wind', 9.4, 0, 3.5, 16, 5, 11, { way: [-4.5, 0, 0] });
  }
  r.mark('brazier', -3.2, 0, 7.2);
  for (const [x, z] of [[-14.6, 5], [-10, -12], [-3.6, -13]] as const) r.mark('den', x, 0, z);
  r.mark('haunt', -6, 0, 1);
  r.mark('haunt', 7.4, ground(7.4, 7), 7);
};

/* ---------- First Field ---------- */
/** A white sea with a great red wheel half sunk in it. */
const field: Shape = (m, r) => {
  const low = after(r) ? 2 : 0,
    down = (p: P): P => [p[0], Math.max(0.03, p[1] - low * smooth(0.2, 3, p[1]) * smooth(9, 14, Math.hypot(p[0] - 8, p[2] + 25))), p[2]],
    wave = swell(r),
    // The way people walk: round the shoulder of the hill, through the wheel, to the lamp. The way to the shed. And straight down, the way one goes anyhow.
    way = track([[-41.8, 25.95, -15.4], [-39, 24.7, -13.6], [-33.4, 21.9, -5.6], [-25.6, 18.7, 3.2], [-17, 14.6, 7], [-9.4, 10.4, 3.6], [-4.4, 7.4, -5.6], [-1.6, 5, -16], [2.4, 3.6, -23.4], [8, 3.1, -25], [14, 3, -26.2], [22, 2, -27.2], [31, 1, -30], [37.6, 0.2, -37], [39.3, 0, -43.4]].map((p) => down(p as P)), 2.4),
    side = track([[-17, 14.6, 7], [-8.6, 11, 14.6], [3, 7.2, 19.6], [15, 3.6, 21.6], [27, 1.6, 23], [36, 0.4, 26.6], [43.4, 0, 28.3]].map((p) => down(p as P)), 2.4),
    gully = track([[-41.8, 25.95, -16], [-39.4, 24.7, -16.2], [-34, 21.7, -17], [-26, 17.7, -18.4], [-17, 12.7, -20.2], [-8.6, 8.1, -22], [-2, 4.9, -23.2], [4, 3.4, -24.4]].map((p) => down(p as P)), 4),
    heap = (x: number, z: number) => {
      const t = Math.max(0, Math.min(1, (x + 41.6) / (46 + 5 * Math.sin(z / 13)))),
        high = 25.9 * (0.42 + 0.58 * Math.exp(-(((z + 13) / 23) ** 2)));
      return high * (1 - t);
    },
    hills = (x: number, z: number) =>
      4.4 * hump(x, z, 20, -3, 30, 15, 0.5) + 4.6 * hump(x, z, 27, 38, 32, 15) + 3.6 * hump(x, z, 35, 9, 17, 17) + 4.4 * hump(x, z, -2, -41, 44, 13) + 4.6 * hump(x, z, 42, -13, 12, 26) + 3 * hump(x, z, -8, 42, 40, 12) + 2 * hump(x, z, 9, -12, 20, 12, 0.2) + 2.4 * hump(x, z, 18, -39, 9, 12) + 3.4 * hump(x, z, 30, -40, 9, 12),
    // Swept every morning: as level as the boards laid there.
    pads = [[38.6, -41]] as const,
    banks: Ground = pressed((x, z) => {
      const h = heap(x, z),
        base = Math.hypot(h, 1.6),
        y = base + hills(x, z) + mix(1.9, 0.9, smooth(3, 12, h)) * sea(x, z, 15) + 0.35 * wave(x, z, 10) - 0.9;
      // Under the boards of the gallery, not through them; and as high in the wheel as at its door.
      return Math.max(0.03, mix(3.2, Math.min(y, x < -40 ? 25.94 : 99) - low, smooth(5, 9.5, Math.hypot(x - 8, z + 25))));
    }, [gully, way, side], 4),
    // The easterly has cut scallops across the open slope. Fade them on the beaten paths.
    snow: Ground = (x, z) => {
      const t = smooth(-41, -36, x) * smooth(40, 34, x) * smooth(7, 14, Math.hypot(x - 8, z + 25)),
        open = Math.min(way.at(x, z).off, side.at(x, z).off),
        ridge = sea(x + 1.6 * Math.sin(z / 4.6), z, 8.6),
        edge = sea(x + z * 0.14, z - 1.7, 5.3);
      return banks(x, z) + t * smooth(0.8, 4, open) * (0.64 * ridge ** 2 + 0.24 * edge ** 3);
    },
    // By the shed the wall is out, and the lint goes on through it.
    through: Ground = (x, z) => mix(breach(z - 28.3), snow(x, z), Math.max(smooth(40, 34, x), smooth(5, 8, Math.abs(z - 28.3)))),
    ground: Ground = (x, z) => pads.reduce((y, [a, b]) => mix(0.04, y, smooth(3, 5, Math.max(Math.abs(x - a), Math.abs(z - b)))), through(x, z));

  r.floor({ ...boards, tint: 0x857a78 });
  const top = land(m, r, ground, { step: 1.49, ways: low ? [] : [way, side], late: [[5, 4.6], [3.4, 4]], bare: low ? 0.09 : 0 });
  if (low) {
    tram(m, [[39.3, 0, -43.8], [38.6, 0, -35], [33, 0, -25], [27, 0, -20]]);
    tram(m, [[36.4, 0, 22.2], [30, 0, 19.4], [24.6, 0, 22], [23.6, 0, 29.4]]);
    cart(m, 33.6, 0.16, -26, -2.5, { nose: 0.02, load: 0 });
    sprouts(m, [[20, -13, 9], [27.6, -8, 11], [36.4, -31, 7], [31.4, -34, 10], [22, 13.5, 12], [36.4, 17, 10], [30.6, 24, 8], [41, 10, 7], [12.6, 30, 6], [13, 16, 7], [24, -29, 6]], ground);
  }

  // On the shoulders the wind has curled the last fall over into narrow, broken lips.
  for (const [x, z, run, thick] of [[-37, -25, 9, 0.34], [-30, -31, 12, 0.51], [-21, -18, 8, 0.43], [-27, -16, 10, 0.42], [-11, -17, 9, 0.55], [-4, -13, 11, 0.37], [18, 8, 12, 0.57], [27, 13, 7, 0.36], [30, 28, 10, 0.49]] as const) {
    const end = x + 2.4 * Math.cos(x);
    lodged(m, [x, 0, z], [end, 0, z + run], 1.82, thick, { on: top, every: 0.94, solid: true });
  }
  // What is left of the walls. North it still stands, with its great windows; the rest is lower the further off it is, so that the snow goes on past it.
  const over = (y: number, x: number, z: number) => Math.max(y, ground(x, z) + low + 4.6);
  ruin(m, r, 'n', { top: (x) => mix(30.6, 27.8, smooth(-30, 20, x)) + 0.9 * Math.sin(x / 5), hole: { y: 8.6, w: 4.6, h: 13 }, wool: 0.5, rough: 0.5, piers: -1.4 });
  // Below the last rafters a whole bay has gone. Only the arch of the next
  // window still ties its piers together. Beyond it the wall goes under the lint.
  const west = (z: number) => mix(31.4, 14.3 + 2.7 * Math.cos((z - 9) / 4) + 1.7 * Math.sin(z / 2), smooth(-4, 10, z));
  ruin(m, r, 'w', { top: west, hole: { y: 26.9, w: 4, h: 3.2, skip: (z) => z > -20 }, wool: 0.5, rough: 1.4, piers: -1.6 });
  const spring = 22.4, brick = { ...wall, tint: 0x9c726c };
  for (const z of [12, 20]) {
    m.box(-42.78, 0, z, 1.36, spring - 0.47, 1.55, brick, 'bt');
    m.box(-42.74, spring - 0.47, z, 1.66, 0.47, 1.96, wall);
  }
  const arch = (i: number, radius: number, x: number): P => [x, spring + Math.sin(i * Math.PI / 16) * radius, 16 + Math.cos(i * Math.PI / 16) * radius];
  for (let i = 0; i < 16; i++) {
    const a = (j: number, t: number) => arch(j, t, -42.12), b = (j: number, t: number) => arch(j, t, -43.44);
    m.quad(a(i, 3.24), a(i + 1, 3.24), a(i + 1, 4.76), a(i, 4.76), { ...brick, tint: i === 7 || i === 8 ? 0xd2bfb2 : brick.tint });
    m.quad(b(i, 3.24), b(i + 1, 3.24), a(i + 1, 3.24), a(i, 3.24), { ...brick, double: true });
    m.quad(a(i, 4.76), a(i + 1, 4.76), b(i + 1, 4.76), b(i, 4.76), { ...brick, double: true });
  }
  tube(m, Array.from({ length: 13 }, (_, i) => arch(i + 2, 4.76, -42.7)), (t) => 0.08 + 0.64 * Math.sin(t * Math.PI), deco(k.floor), { n: 7 });
  for (const z of [14.4, 16, 17.6]) beam(m, [-42.7, 6, z], [-42.7, spring + Math.sqrt(3.3 ** 2 - (z - 16) ** 2), z], 0.11, 0.11, deco(dark));
  beam(m, [-42.7, 21, 12.2], [-42.7, 21, 19.8], 0.13, 0.13, deco(dark));
  // At the low end it has fallen almost to the drift, apart from a pier
  // and two short shoulders of brick. Keep the drops small enough for the
  // broken courses along the top of the mill wall.
  const south = (x: number) => x < -8
    ? 10.45 + 3.1 * Math.exp(-(((x + 28) / 6) ** 2)) + 0.82 * Math.sin(x / 2.2)
    : over(8 + 0.8 * Math.sin(x / 7), x, 43);
  ruin(m, r, 's', { top: south, hole: { y: 3.6, w: 4, h: 9, every: 3, skip: (x) => x < 0 }, wool: 0.66, rough: 1.35, piers: -1.8, crumble: (x) => x < 0 });
  const cheek = (z: number) => Math.abs(z - 28.3);
  ruin(m, r, 'e', { top: (z) => cheek(z) < 5 ? 3 : cheek(z) < 9 ? mix(6.6, 11, smooth(5, 9, cheek(z))) : over(mix(30.4, 10, smooth(-33, -21, z)) + 0.8 * Math.sin(z / 5), 43, z), hole: { y: 3.4, w: 3.6, h: 9, every: 2, skip: (z) => z > 12 || z < -20 }, wool: 0.6, rough: 0.7, piers: -1.8 });

  // The last piece of roof that still holds: one comes out under it, and it ends.
  lastRoof();
  function lastRoof() {
    const rnd = chance(m, 4, 9, 2),
      Z = [-32, -29, -26, -23, -20.4, -17.6, -14.8, -12, -9.4, -6.6],
      eave = [2.6, 5.4, 6.3, 6.9, 6.6, 7.2, 6.9, 6.2, 5.1, 2.2],
      under: Coat = { tex: 'plank', tint: 0x574e56, solid: 'wood', cell: 3 },
      at = (out: number, z: number, up = 0): P => [-43.4 + out, 31.4 - out * 0.29 + up, z];
    for (let i = 1; i < Z.length; i++) {
      const [z0, z1, a, b] = [Z[i - 1], Z[i], eave[i - 1], eave[i]];
      m.quad(at(0, z0), at(a, z0), at(b, z1), at(0, z1), under);
      m.quad(at(0, z1, 0.1), at(b, z1, 0.1), at(a, z0, 0.1), at(0, z0, 0.1), { tex: 'snowroof', tint: 0xb4a6a8, solid: 'wood', cell: 4 });
      // Snow on it, thick at the edge, and what hangs from that.
      m.quad(at(0, z1, 0.3), at(b + 0.15, z1, 0.55), at(a + 0.15, z0, 0.55), at(0, z0, 0.3), { ...k.floor, cell: 4 });
      m.quad(at(a + 0.15, z0, 0.02), at(b + 0.15, z1, 0.02), at(b + 0.15, z1, 0.55), at(a + 0.15, z0, 0.55), { ...k.floor, cell: 3 });
      const p = at(a + 0.32, z0, 0.1),
        q = at(b + 0.32, z1, 0.1);
      k.cornice(m, p, q, { h: 0.4 + 0.5 * rnd() });
      beam(m, at(0, z1 - 0.2, -0.16), at(b - 0.5 + rnd() * 1.3, z1 - 0.2, -0.16), 0.2, 0.3, { ...deco(old), tint: 0x4c444c });
    }
    beam(m, at(5.3, -31, -0.42), at(5.3, -8.4, -0.42), 0.26, 0.34, { ...dark });
    for (const z of [-28.6, -21, -10.4]) {
      column(m, -38.1, Math.max(0, ground(-38.1, z) - 1.4), z, 29.5, { r: 0.24 });
      for (const s of [-1, 1]) beam(m, [-38.1, 28, z], [-38.1, 29.45, z + s * 1.5], 0.12, 0.16, deco(dark));
    }
  }

  // Galleries: in from the gate, round by the north to the thicket's door. Bits of it have gone.
  const G = 26;
  gallery(m, [-42, G, -43], [-42, G, -21.3], 2.8, { hold: 'right', rail: 'l' });
  gallery(m, [-42.5, G, -21.3], [-42.5, G, -10.6], 1.8, { hold: 'right', lint: false });
  gallery(m, [-40.6, G, -41.8], [32, G, -41.8], 2.4, { hold: 'left', rail: 'r', gaps: [[14, 17.4], [37, 41], [57, 60.6]], open: [[0, 2.4], [19.2, 24.6], [41, 45]] });
  flight(m, [38.8, 24, -41], [32, G, -41.6], 2.2, { rail: 'r' });
  gallery(m, [38.6, 24, -39.4], [43.4, 24, -39.4], 5.6, { hold: 'left', rail: 'r', open: [[2.2, 5]] });
  lodged(m, [38.9, 24, -36.68], [41, 24, -36.68], 0.7, 0.34);
  lodged(m, [43.1, 24, -42.02], [39.2, 24, -42.02], 0.82, 0.58);
  // And from the bottom of the hall up to that door, for whoever fell.
  flight(m, [42.2, Math.max(0, ground(42.2, -6) - 0.4), -6], [42.2, 12.4, -22], 2, { rail: 'l', floor: ground });
  gallery(m, [42.2, 12.4, -22], [42.2, 12.4, -24], 2, { hold: 'right', rail: 'l' });
  flight(m, [42.2, 12.4, -24], [42.2, 24, -37], 2, { rail: 'l' });

  wheel(m);
  // Out of the wind, in there: a reel to sit on, and a mitten somebody is knitting straight off the drum.
  const [sx, sz] = [8.8, -22.4],
    sy = top(sx, sz),
    reel = deco({ ...old, tint: 0xb39a7e }),
    needle = deco({ tex: 'iron', tint: 0xd8d4de });
  turned(m, sx, sy - 0.06, sz, [[0, 0.36], [0.09, 0.36], [0.1, 0.2], [0.42, 0.2], [0.43, 0.36], [0.52, 0.36]], 12, { ...reel, solid: 'wood' });
  c.tilted(m, sx, sy + 0.47, sz, 0.5, 0, 0, () => {
    for (const s of [-1, 1]) {
      m.bar([-0.34 * s, 0.05, -0.2], [0.42 * s, 0.13, 0.26], 0.018, needle, 5, 0.018);
      turned(m, -0.34 * s, 0.02, -0.2, [[0, 0.02], [0.03, 0.045], [0.06, 0.02]], 6, needle);
    }
    // As far as the thumb.
    k.soft(m, 0.02, 0.18, 0.3, 0.42, 4, 5, (u, v) => 0.05 + 0.07 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.3 * v * v), { ...redWool, solid: false });
    m.bar([0.13, 0.08, 0.12], [0.27, 0.05, 0.02], 0.05, deco(redWool), 6, 0.035);
  });
  turned(m, sx - 0.62, sy - 0.03, sz + 0.2, [[0, 0.1], [0.1, 0.19], [0.24, 0.18], [0.35, 0.06]], 9, deco(redWool));
  const loose = onWheel(0.8, 1.08, WHEEL.inner + 0.03);
  tube(m, c.spline([[sx + 0.1, sy + 0.6, sz + 0.1], [sx - 0.3, sy + 0.05, sz + 0.5], [sx - 0.62, sy + 0.3, sz + 0.2], [sx - 0.5, sy + 2.2, sz + 1.6], [loose[0], loose[1] - 1.2, loose[2] - 0.1], loose], 18), 0.024, deco(redWool), { n: 4, caps: false });
  // One end of its wool has run off the drum and up the hill to the door, where the wind took it.
  const strand = [onWheel(-4.4, 1.75, WHEEL.rim + 2.12), onWheel(-5.2, 2.05, WHEEL.rim + 1.86)].concat(
    c.spline([[-3.4, 0, -12.6], [-8, 0, -9], [-13, 0, -12.6], [-18.4, 0, -14.4], [-22.4, 0, -10.4], [-27, 0, -9.4], [-31, 0, -13.4], [-35.4, 0, -14.4], [-38.4, 0, -11.6], [-40.6, 0, -12.6], [-42.2, 0, -14.4], [-43.7, 0, -14.7]].map((p) => p as P), 84).map(([x, , z]): P => [x, mix(26.1, top(x, z), smooth(-41.4, -38.7, x)) + 0.08, z]),
  );
  tube(m, strand, (t) => mix(0.24, 0.05, t ** 0.7) * (1 + 0.2 * Math.sin(t * 90)), redWool, { n: 5 });
  // Snow has come in on to the boards as far as the wind could push it, and lies over their edge: one steps out on to the hill and never sees where the floor stopped.
  k.soft(m, -40.9, -15.6, 5, 10.6, 10, 10, (u, v) => {
    const [x, z, side] = [-40.9 + u * 2.5, -15.6 + v * 5.3, smooth(0.6, 1, Math.abs(v))],
      out = smooth(-41.4, -38.7, x);
    return mix(26.04 + 0.12 * (1 - v * v) * smooth(0.08, 0.5, Math.abs(v)) - 0.06 * side, top(x, z) - 0.12 * smooth(0.6, 1, out), out);
  }, k.floor);

  // Two columns of the north row still carry what they were put up for: a girder, tied back to the wall.
  for (const x of [-14, -8.9]) {
    column(m, x, Math.max(0, ground(x, -36) - 1.4), -36, 24.4, { r: 0.44 });
    girder(m, [x, 25.6, -35.6], [x, 25.6, -43.3], 1.2);
  }
  girder(m, [-16.6, 25.6, -36], [-7.8, 25.6, -36], 1.2);
  // Of the south row there are stumps, and the rest of each lies where it fell, one end in the snow.
  for (const [x, z, h, yaw, long] of [[-14, 28, 2.6, 0.5, 9], [2, 28, 3.4, 1.1, 10], [18, 28, 1.8, 2.7, 8]] as const) {
    const g = top(x, z),
      [fx, fz] = [x + Math.sin(yaw) * (long + 1.2), z + Math.cos(yaw) * (long + 1.2)];
    column(m, x, Math.max(0, g - 1.4), z, g + h, { r: 0.44, broken: true });
    tube(m, [[x + Math.sin(yaw) * 1.2, top(x + Math.sin(yaw) * 1.2, z + Math.cos(yaw) * 1.2) + 0.75, z + Math.cos(yaw) * 1.2], [fx, top(fx, fz) - 0.15, fz]], () => 0.4, { ...iron, solid: 'metal' }, { n: 8 });
  }

  // The overseer's cabin, up where he could see everybody. His light is on.
  m.at(35, 0, 8, -1.89, () => {
    const Y = 6.6;
    for (const [x, z] of [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.8], [2.2, 1.8]]) m.bar([x, 0.03, z], [x * 0.9, Y + 0.1, z * 0.9], 0.18, dark, 6);
    for (const s of [-1, 1]) beam(m, [s * 2.15, 2.4, -1.7], [s * 2, Y, 1.7], 0.1, 0.16, deco(dark));
    m.box(0, Y, 0, 6.4, 0.3, 5.4, old);
    m.box(0, Y + 0.3, -0.6, 5, 2.9, 3.8, { ...old, tint: 0x8a7a7a }, 'b');
    m.quad([-1.9, Y + 1.1, 1.33], [1.3, Y + 1.1, 1.33], [1.3, Y + 2.6, 1.33], [-1.9, Y + 2.6, 1.33], { tex: 'frostpane', tint: 0xffc070, glow: 1, solid: false, cell: 3 }, [[0, 0], [2, 0], [2, 1], [0, 1]]);
    m.quad([-2.53, Y + 1.1, -0.8], [-2.53, Y + 1.1, 0.92], [-2.53, Y + 2.6, 0.92], [-2.53, Y + 2.6, -0.8], { tex: 'frostpane', tint: 0xffae5c, glow: 1, solid: false }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    m.box(-0.3, Y + 0.96, 1.47, 3.55, 0.14, 0.42, old);
    m.box(-2.6, Y + 0.96, 0.06, 0.34, 0.14, 1.98, old);
    for (const x of [-1.96, -0.3, 1.36]) m.box(x, Y + 1.1, 1.36, 0.11, 1.58, 0.13, old);
    for (const s of [-1, 1]) {
      beam(m, [s * 2, Y - 1.5, 1.66], [s * 2.95, Y, 2.44], 0.21, 0.23, old);
      beam(m, [s * 2, Y - 1.5, -1.66], [s * 2.95, Y, -2.44], 0.21, 0.23, old);
    }
    m.lamp(-0.3, Y + 1.7, 2.8, 0xffa850, 14, 2.9);
    r.halo(-0.3, Y + 1.8, 1.7, 0xffa040, 4.4, 1);
    k.roof(m, 0, Y + 3.17, -0.6, 6, 5, 1.7, { ends: { ...old, tint: 0x8a7a7a }, under: true });
    k.chimney(m, 1.75, Y + 4.04, -1.39, 0.77, 2.78, { pots: 1, lean: 0.08 });
  });
  // Somebody lives under here: a roof up to its eaves in it, a window, a pipe.
  k.roof(m, 24, 0.9, -37.6, 13, 7.4, 3.6, { yaw: 0.08, ends: { ...old, tint: 0x8f7d78 } });
  k.dormer(m, r, 25.6, 1.9, -33.9, 2.5, { yaw: -0.5, glow: 0.8, deep: 2.6 });
  k.chimney(m, 20.4, 3.4, -38.6, 1.8, 5.6, { lean: 0.05, pots: 2 });

  // The last cart, where it stuck; a basket that got away; and what somebody still does every morning at both doors.
  cart(m, 6.4, ground(6.4, 22.4) - 0.5, 22.4, 1.9, { nose: 0.1, load: low ? 0 : 3 });
  skep(m, 20.6, ground(20.6, 17) - 0.2, 17, 0.6);
  swept(m, 38.6, 0.05, -41, 4.6, 4, 0, [36.2, 2.6, -43.2]);
  // Through the gap in the wall the herd goes every day, over what has come down from both sides of it.
  fallen(m, 41.8, 22.3, top, 6, 3, wall);
  fallen(m, 42, 34.4, top, 4, 2.4, wall);
  hooves(m, [[43.6, 0, 28.5], [41, 0, 28], [37, 0, 26.4], [32, 0, 24.6], [26, 0, 22.4]], top, { every: 1.15, size: 0.3, gauge: 0.62 });
  mitts(m, [33.4, 5.4, 10.4], [34, 5, 26], 7);
  // The wheel's little sister.
  k.roller(m, 25, 4.35, 36.4, 8.4, 11, { stand: false, yaw: 0.2, axle: true });
  k.dune(m, 25, 7.9, 36, 9, 5, 1.1, { yaw: 0.2 });
  m.at(25, 4.35, 36.4, 0.2, () => {
    for (const s of [-1, 1]) {
      c.tilted(m, s * 5.57, 0, 0, 0, 0, -Math.PI / 2, () => {
        turned(m, 0, -0.13, 0, [[0, 2.17], [0.29, 2.17], [0.29, 1.91]], 24, { ...iron, tint: 0x8f6f58 }, { caps: false });
        turned(m, 0, -0.15, 0, [[0, 1.04], [0.48, 1.04]], 16, dark);
      });
      for (const z of [-1.48, 1.48]) beam(m, [s * 5.88, -4.23, z], [s * 5.88, -0.61, z * 0.26], 0.39, 0.37, old);
    }
  });
  // The great loom to the west stands in its own dust: nothing over there may show where it ends.
  r.mist(-185, -70, 0, 210, 230, 460, low ? 0xb2abc4 : 0xa4a9d6, 0.022);
  portal(m, r, 'dr-1', { lamp: false });
  portal(m, r, 'dr-2');
  portal(m, r, 'dr-3');
  lip(m, top, 43.45, 44, 28.3, 0);
  rags(m, r, way, top, { every: 10, from: 9, lit: (i) => i % 3 === 1, blow: -Math.PI / 2 });
  rags(m, r, side, top, { every: 10, from: 7, lit: (i) => i === 2, blow: -Math.PI / 2 });
  for (const [x, z, yaw] of [[-13, 15, 0.5], [-6.6, 19, -0.4], [-9.6, 22.6, 2.4], [17.4, 7, 1.2], [36, -20, 0.1]] as const) r.mark('fleece', x, ground(x, z), z, yaw);
  if (!low) {
    chill(m, r, 0.5);
    m.zone('wind', 4, 0, 0, 76, 30, 80, { way: [-3.4, 0, 0.6] });
  }
  // Fires: at the top, where you'd turn back for it, and under the cabin.
  r.mark('brazier', -35.6, ground(-35.6, -8.6), -8.6);
  r.mark('brazier', 32.6, ground(32.6, 11), 11);
  // Behind the wheel, out of the wind.
  r.mark('lint', 17.4, top(17.4, -33), -33);
  for (const [x, z] of [[35, 6], [-9, 24], [-24, 27]] as const) r.mark('den', x, ground(x, z), z);
  for (const [x, z] of [[20, 14], [-14, 18], [30, -24], [4, 6], [-20, -24]] as const) r.mark('haunt', x, ground(x, z), z);
};

export default { lintgate, field };
