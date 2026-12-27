/**
 * Where the last step went down through the mill's wall, and took a piece of the wall with it. First Sump and Crank Hall each build their half of it.
 *
 * The wall is one wall, so it is one bond: where a course ends at the hole, it ends at one of its own painted joints, or in the middle of a stone that broke.
 * It stands on what is left of it, and what is over it hangs in a ring of wedge stones that was always in there, as in every wall of the works that has to
 * carry something. Under the ring it is only filling, and that is what fell out. Two of the ring's own stones didn't hold either.
 */
import type { ShapeKit } from '../../types';
import { half } from '../../hollow';
import { chance, mix, shade, tilted, type Coat, type Mason, type P } from './bed';

/** The mill's wall is laid larger than the rest of the works, four metres to the sheet, so that its courses come out the same on either side of it. */
export const LAID = 4;
/** One sheet of it, course by course from below: how high (in texels, 32 to the metre), and where in it the upright joints are. As painted by `quaystone`. */
const SHEET: [high: number, joints: number[]][] = [
  [28, [0, 33, 84]],
  [24, [17, 68, 101]],
  [28, [8, 41, 87]],
  [22, [24, 78, 112]],
  [26, [8, 47, 87]],
];
const TEXEL = LAID / 128,
  mod = (v: number, n: number) => ((v % n) + n) % n,
  /** Where course `i` begins, counted from the sill. */
  bed = (i: number) => Math.floor(i / 5) * LAID + SHEET.slice(0, mod(i, 5)).reduce((s, [h]) => s + h, 0) * TEXEL,
  sheet = (i: number) => SHEET[mod(i, 5)];
type Pic = [number, number][];
/** The picture of one painted stone out of course `i`, with its joints, or only the raw middle of it. */
function picture(i: number, n: number, raw = false): Pic {
  const [h, js] = sheet(i),
    x = js[mod(n, js.length)],
    w = mod(js[mod(n + 1, js.length)] - x, 128),
    o = raw ? 5 : 0,
    [u0, u1, v0, v1] = [(x + o) / 128, (x + Math.min(w, 34) - o) / 128, bed(mod(i, 5)) / LAID + o / 128, bed(mod(i, 5)) / LAID + (h - o) / 128];
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
}

/** How far the wall stands out into either room, round the hole. Together that is how thick it is. */
export const PROUD = 2;
/** What of it is the front skin, and what is behind. */
const SKIN = 1;
/** The ring: which course it stands on, how deep its stones are, and how its underside opens towards the room, so that whoever floats up under it slides out. */
const FOOT = 7,
  DEEP = 1.08,
  within = (z: number) => 3.45 + z * 0.42,
  middle = (z: number) => bed(FOOT) - 0.25 + z * 0.2,
  /** Its lowest stones reach a little further down than the middle, to where they stand. */
  LOW = 0.05;
/** The whole of it, from the middle to its ends (left and right for whoever walks from the Sump into the Hall), and up to where it slopes back to the wall. */
const ENDS = { left: 6.36, right: 5.9 },
  TOP = 12,
  HAIR = 0.02;
/** How near the middle the courses come: in the thick of the wall, where both rooms have to agree, and about where they end on its face. */
const THICK_: Record<Hand, number[]> = {
    left: [3.9, 3.55, 3.85, 3.5, 3.7, 3.2, 3.3],
    right: [3.6, 3.9, 3.7, 3.95, 3.6, 3.85, 3.45],
  },
  FACE: Record<Hand, number[]> = {
    left: [4.3, 4.2, 4.3, 4.05, 3.95, 3.7, 3.6],
    right: [4.1, 4.3, 4.2, 4.3, 4.25, 4.2, 4.1],
  };
type Hand = 'left' | 'right';

/** Lays stones on one side of the middle: `a` is how far out from it, whichever side that is. */
function hand(m: Mason, d: number, coat: Coat, tone: (y: number, z: number) => number) {
  const quad = (pts: [P, P, P, P], uv?: Pic, k_ = 1, cell = 99) => {
    const order = d > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2],
      p = order.map((i): P => [pts[i][0] * d, pts[i][1], pts[i][2]]);
    m.quad(p[0], p[1], p[2], p[3], { ...coat, cell }, uv && (order.map((i) => uv[i]) as Pic), { tint: order.map((i) => shade(coat.tint!, Math.sqrt(tone(pts[i][1], pts[i][2]) * k_))) });
  };
  /** One stone, its inner end broken or dressed. `i`: which course it is out of. */
  const stone = (i: number, [a0, a1]: number[], [y0, y1]: number[], [z0, z1]: number[], o: { painted?: boolean; raw?: number; k?: number; back?: boolean; outer?: boolean } = {}) => {
    const c = chance(m, a0 * d, y0, z1, i + 31),
      j = () => (c() - 0.5) * 0.09,
      // How much of its corner is gone.
      e = o.raw ?? 0.07 + c() * 0.16,
      n = Math.floor(c() * 3),
      kk = (o.k ?? 1) * (0.93 + c() * 0.14),
      raw = picture(i, n, true),
      [l, h] = [a0 + e, a0 + e * 0.8],
      f: P[] = [[l + j(), y0 + 0.02, z1], [a1, y0, z1], [a1, y1, z1], [h + j(), y1 - 0.02, z1]],
      s: P[] = [[a0 + j(), y0, z0], [a0 + j(), y0 + 0.02, z1 - e], [a0 + j(), y1 - 0.02, z1 - e * 1.2], [a0 + j(), y1, z0]];
    // With `painted` its face is the piece of wall it always was.
    quad([f[0], f[1], f[2], f[3]], o.painted ? undefined : picture(i, n), kk);
    quad([s[0], s[1], s[2], s[3]], picture(i, n + 1), kk * 0.94);
    quad([s[1], f[0], f[3], s[2]], raw, kk * 1.12);
    quad([s[2], f[3], f[2], [a1, y1, z0]], raw, kk);
    quad([s[2], [a1, y1, z0], [a1, y1, z0], s[3]], raw, kk);
    quad([s[0], [a1, y0, z0], f[1], f[0]], raw, kk * 0.8);
    quad([s[0], f[0], f[0], s[1]], raw, kk * 0.8);
    if (o.back) quad([[a1, y0, z0], s[0], s[3], [a1, y1, z0]], picture(i, n + 1), kk);
    if (o.outer) quad([f[1], [a1, y0, z0], [a1, y1, z0], f[2]], picture(i, n + 2), kk);
  };
  return { quad, stone };
}

/** One stone of a ring round (0, middle), between two angles; 0 is on the right, for whoever looks at its front. */
function wedge(m: Mason, [t0, t1]: number[], [z0, z1]: number[], coat: Coat, tone: (y: number, z: number) => number, n: number, o: { slid?: number; back?: boolean; inner?: boolean } = {}) {
  const at = (t: number, r: number, z: number): P => [Math.cos(t) * (within(z) + r), middle(z) + Math.sin(t) * (within(z) + r) - (o.slid ?? 0), z],
    q = (a: P, b: P, c: P, d: P, uv: Pic, kk = 1) => m.quad(a, b, c, d, { ...coat, cell: 99 }, uv, { tint: [a, b, c, d].map((p) => shade(coat.tint!, Math.sqrt(tone(p[1], p[2]) * kk))) }),
    [face, side, raw] = [picture(n % 2 ? 0 : 2, n), picture(4, n + 1), picture(2, n + 2, true)],
    // Its own edge is worn off towards the room, and only there: what floats out along the underside is not to catch on it.
    w = o.inner ? 0 : 0.09,
    [A, B, C, D] = [at(t1, w, z1), at(t0, w, z1), at(t0, DEEP, z1), at(t1, DEEP, z1)],
    [E, F] = [at(t1, 0, z1 - w), at(t0, 0, z1 - w)],
    [G, H] = [at(t1, 0, z0), at(t0, 0, z0)],
    [I, J] = [at(t0, DEEP, z0), at(t1, DEEP, z0)];
  q(A, B, C, D, face);
  if (w) q(E, F, B, A, raw, 1.15);
  q(G, H, F, E, side, 0.92);
  q(F, H, I, C, side, 0.9);
  q(G, E, D, J, side, 0.9);
  if (o.back) q(H, G, J, I, face);
}

/** Its half in this room. `down` is how far below the sill the floor is, `wall` how high the wall is that it belongs to, `up` where the buttress over it ends, above the sill. */
export function breach(m: Mason, r: ShapeKit, id: string, o: { down?: number; wall: number; up: number; coat: Coat; pier: { wide: number; out: number; at: number }; gone: { left?: number[]; right?: number[]; ring: number[]; slid?: number } }) {
  const q = r.doors[id],
    { side } = half(r, id),
    down = o.down ?? 0,
    coat: Coat = { ...o.coat, uv: LAID, foot: 0 },
    foot = o.coat.foot ?? 0,
    clamp = (v: number) => Math.min(1, Math.max(0, v)),
    // As light as the wall is at that height, wetter to about where one stands, and darker the further in.
    tone = (y: number, z: number) => (1 - foot * (1 - clamp((y + down) / o.wall)) ** 2) * mix(0.74, 1, clamp((y + 0.6) / 3.4)) * mix(0.7, 1, clamp(z / PROUD));
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    // In here one looks at the wall from inside the room: z out of it. Left and right change places between the two rooms.
    for (const which of ['left', 'right'] as Hand[]) {
      const d = (which === 'left' ? -1 : 1) * -side,
        end = ENDS[which],
        { quad, stone } = hand(m, d, coat, tone),
        c = chance(m, d, 1, 1, 5);
      for (let i = 0; i < FOOT; i++) {
        // A hair short of its joints, as one of them is level with the step in the Sump.
        const [y0, y1] = [bed(i) + HAIR, bed(i + 1) - HAIR],
          // Where the painted joints of this course are, going out.
          joints: number[] = [],
          from = FACE[which][i];
        for (let t = -3; t <= 3; t++) for (const j of sheet(i)[1]) joints.push(d * (t * LAID + j * TEXEL));
        const out = joints.filter((a) => a > from - 0.2 && a < end - 0.5).sort((a, b) => a - b),
          whole = out[0] ?? end,
          next = out[1] ?? end,
          gone = o.gone[which]?.includes(i),
          // Too far back for a joint: the rest of the stone before it is still in there.
          short = whole - from > 0.5;
        stone(i, [THICK_[which][i], 4.7], [y0, y1], [0, SKIN]);
        if (short && !gone) stone(i, [from + 0.1, whole], [y0, y1], [SKIN - 0.05, PROUD - 0.05 - c() * 0.12], { painted: true, raw: 0.3 });
        if (!gone && next > whole) stone(i, [whole, next], [y0, y1], [SKIN - 0.05, PROUD + (c() - 0.4) * 0.16], { painted: true });
        quad([[next, bed(i), PROUD], [end, bed(i), PROUD], [end, bed(i + 1), PROUD], [next, bed(i + 1), PROUD]], undefined, 1, 2);
        // What one sees of the stones behind it, where those before it are gone.
        quad([[next, y0, SKIN - 0.05], [next, y0, PROUD], [next, y1, PROUD], [next, y1, SKIN - 0.05]], picture(i, 1));
        quad([[next, y1, PROUD], [end, y1, PROUD], [end, y1, SKIN - 0.05], [next, y1, SKIN - 0.05]], picture(i, 2, true));
        quad([[next, y0, SKIN - 0.05], [end, y0, SKIN - 0.05], [end, y0, PROUD], [next, y0, PROUD]], picture(i, 2, true), 0.8);
      }
      // Below the sill the courses go on, down to whatever this room stands on.
      if (down) quad([[3.4, -down - 0.1, PROUD], [end, -down - 0.1, PROUD], [end, 0, PROUD], [3.4, 0, PROUD]], undefined, 1, 2);
      // Its end, and what is between that and the ring.
      quad([[end, -down - 0.1, PROUD], [end, -down - 0.1, 0.5], [end, TOP, 0.5], [end, TOP, PROUD]], undefined, 1, 2);
      quad([[within(PROUD) + DEEP - 0.06, bed(FOOT), PROUD], [end, bed(FOOT), PROUD], [end, TOP, PROUD], [within(PROUD) + DEEP - 0.06, TOP, PROUD]], undefined, 1, 2);
      // A course that throws the water off, and the slope behind it.
      const [lip, b0] = [0.14, TOP - 13 * TEXEL];
      quad([[0, b0, PROUD + lip], [end + lip, b0, PROUD + lip], [end + lip, TOP, PROUD + lip], [0, TOP, PROUD + lip]], undefined, 1.1, 2);
      quad([[end + lip, b0, PROUD + lip], [end + lip, b0, 0.5], [end + lip, TOP, 0.5], [end + lip, TOP, PROUD + lip]], undefined, 1.1, 2);
      quad([[0, b0, PROUD - 0.1], [end + lip, b0, PROUD - 0.1], [end + lip, b0, PROUD + lip], [0, b0, PROUD + lip]], undefined, 0.7, 2);
      quad([[end - 0.1, b0, 0.5], [end + lip, b0, 0.5], [end + lip, b0, PROUD], [end - 0.1, b0, PROUD]], undefined, 0.7, 2);
      quad([[0, TOP, PROUD + lip], [end + lip, TOP, PROUD + lip], [end + lip, TOP + 1.25, 0.55], [0, TOP + 1.25, 0.55]], undefined, 1.15, 2);
      quad([[end + lip, TOP, PROUD + lip], [end + lip, TOP, 0.55], [end + lip, TOP + 1.25, 0.55], [end + lip, TOP + 1.25, 0.55]], undefined, 1, 2);
      // A little of the filling has stayed up under the ring on the side that stood.
      if (which === 'left') {
        stone(FOOT, [3.1, 4.2], [bed(FOOT), bed(FOOT + 1)], [0.25, 1.5]);
        stone(FOOT + 1, [2.85, 3.9], [bed(FOOT + 1), bed(FOOT + 2)], [0.3, 1.3], { raw: 0.35 });
      }
    }
    // The same light on both halves of it, or the water of one room would end in a line where the other begins. And without it one wouldn't see how thick the wall is.
    m.lamp(0, 5, 0, 0xffdca8, 9, 1.8);
    // The ring, two stones deep.
    const flat = { ...coat },
      ring = (n: number, z: number[], back: boolean) => {
        for (let i = 0; i < n; i++) {
          // Counted from the right for whoever walks from the Sump into the Hall.
          const at = side < 0 ? i : n - 1 - i,
            t = [i, i + 1].map((k) => mix(-LOW, Math.PI + LOW, k / n)),
            c = chance(m, i, z[1], n, 3);
          if (!back && o.gone.ring.includes(at)) {
            // The stones over it hold each other. One sees their feet, and the ring behind.
            const p = (a: number, w: number): P => {
              const r = within(PROUD) + DEEP - 0.02 - (PROUD - w) * 0.55;
              return [Math.cos(a) * r, middle(PROUD) + Math.sin(a) * r, w];
            };
            m.quad(p(t[1], z[0]), p(t[0], z[0]), p(t[0], PROUD), p(t[1], PROUD), { ...flat, cell: 99, tint: shade(flat.tint!, 0.7) }, picture(1, 0, true));
            continue;
          }
          wedge(m, t, [z[0], z[1] + (back ? 0 : 0.05 + c() * 0.09)], flat, tone, i, { slid: !back && at === o.gone.slid ? 0.26 : 0, inner: back });
        }
      };
    ring(10, [0, SKIN - 0.02], true);
    ring(11, [SKIN - 0.02, PROUD], false);
    // The wall over it, down to the ring.
    const R = within(PROUD) + DEEP - 0.06,
      n = 22;
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.PI * (1 - i / n), Math.PI * (1 - (i + 1) / n)],
        [p, e] = [a, b].map((t): P => [Math.cos(t) * R, middle(PROUD) + Math.sin(t) * R, PROUD]);
      const pts: P[] = [p, e, [e[0], TOP, PROUD], [p[0], TOP, PROUD]];
      m.quad(pts[0], pts[1], pts[2], pts[3], { ...flat, cell: 2 }, undefined, { tint: pts.map((v) => shade(flat.tint!, Math.sqrt(tone(v[1], v[2])))) });
    }
    const { wide, out, at } = o.pier;
    m.box(at * -side, TOP + 0.3, 0.6 + out / 2, wide, o.up - TOP - 0.3, out, { ...coat, tint: shade(coat.tint!, Math.sqrt(tone(TOP, PROUD))) }, 'b');
  });
}

/** A piece of it that came down in one: courses of so many stones each, still bedded on one another. It lies as it is put, its middle at (x, y, z). */
export function fallen(m: Mason, x: number, y: number, z: number, turn: [yaw: number, pitch: number, roll: number], coat: Coat, rows: [from: number, stones: number[]][], thick = 1) {
  tilted(m, x, y, z, ...turn, () => {
    const { stone } = hand(m, 1, { ...coat, uv: LAID, foot: 0 }, () => 1),
      mid = bed(rows.length) / 2;
    rows.forEach(([from, stones], i) => {
      let a = from;
      stones.forEach((w, n) => {
        stone(i, [a, a + w], [bed(i) - mid, bed(i + 1) - mid], [-thick / 2, thick / 2 + (n % 2 ? 0.04 : -0.03)], { back: true, outer: true, raw: n ? 0.05 : 0.3 });
        a += w;
      });
    });
  });
}
/** One of the ring's own. */
export function wedged(m: Mason, x: number, y: number, z: number, turn: [yaw: number, pitch: number, roll: number], coat: Coat) {
  const t = Math.PI / 2;
  tilted(m, x, y, z, ...turn, () => m.at(0, -middle(1) - within(1) - DEEP / 2, -0.5, 0, () => wedge(m, [t - 0.142, t + 0.142], [0, 1], { ...coat, uv: LAID, foot: 0 }, () => 1, 3, { back: true })));
}
