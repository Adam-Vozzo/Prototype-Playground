/**
 * The Nib Warrens: a quilt thrown over a heap, and everybody lives in it. The hills are patchwork, butter and sage and rose, stitched together, with a round door wherever
 * somebody wanted one and a lamp behind it no bigger than a bead. Overhead and all about is the same quilt from inside, with the day coming through. One door is bound in red: it is
 * a bit too big for a Nib.
 */
import { line } from './hemwork';
import { flat, silhouettes } from './air';
import { hidden, hung, ramp, steps, type Look } from './cloth';
import { blend } from './dress';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { frame } from '../../frame';
import { cuff, cuffAt, worn } from './cuff';

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Ground of the Warrens: felt that has been slept in for years, banked up to the east. */
export function warrenAt(x: number, z: number) {
  let y = 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6);
  for (const [a, b, q, h] of [[-9, -9, 6, 3.2], [-3, 2, 5, 2.4], [-12, 3, 4.4, 1.7], [0, 14, 5, 2.1], [1, -13.4, 6, 4.2]]) y = Math.max(y, h * smooth(q, q * 0.25, Math.hypot(x - a, z - b)));
  // The bank up to the shelf by the north side of the Post.
  // ... and south of the shelf it goes on up against the Post, where the quilt lies on it.
  // The middle fold is trodden out into a gentler approach. Keep the den
  // and the return against the Post at their original heights.
  const toe = 4.6 + 3.4 * smooth(-4, 0, x) * smooth(8.6, 3, x);
  y = Math.max(y, 8 * smooth(-4.4, 8.6, x) * Math.max(smooth(toe, 1.4, z), z < 4.6 ? smooth(6.2, 9, x) : 0) * smooth(-13.4, -9, z));
  return Math.max(0.02, y);
}
const PATCH = [0xffcc48, 0xa8d458, 0xff9c84, 0xffecac, 0x78cca0, 0xffb048, 0xc4e86c, 0x9cc0ff, 0xffb888],
  honey: Coat = { tex: 'plank', tint: 0xf4c890, solid: 'wood', cell: 2.4, glow: 0.14 },
  /** Which piece of cloth it is, always the same for the same place. */
  piece = (i: number, j: number) => PATCH[((((i * 5 + j * 3 + ((i * j) % 4) * 2) % 9) + 9) % 9)];

function ground(m: Mason) {
  const N = 36,
    S = 35 / N,
    // Every piece is stuffed; and under the shelf it lies lower than the boards.
    at = (i: number, j: number): P => {
      const [x, z] = [-17.5 + i * S, -17.5 + j * S],
        y = warrenAt(x, z);
      return [x, x > 8.7 && z < 0.4 ? Math.min(y, 7.2) : y + (i % 2 && j % 2 ? 0.13 : 0), z];
    },
    nor = ([x, , z]: P): P => {
      const [a, b] = [warrenAt(x + 0.4, z) - warrenAt(x - 0.4, z), warrenAt(x, z + 0.4) - warrenAt(x, z - 0.4)],
        l = Math.hypot(a, 0.8, b);
      return [-a / l, 0.8 / l, -b / l];
    };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const [pi, pj] = [i >> 1, j >> 1],
        // The piece about the big hole is another colour from all the rest.
        tint = pi === 12 && (pj === 1 || pj === 2) ? 0xd07048 : worn(pi, pj),
        four: [number, number][] = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]],
        pts = four.map(([a, b]) => at(a, b)) as [P, P, P, P];
      m.quad(...pts, { tex: 'roving', solid: 'cloth', cell: 99 }, four.map(([a, b]): [number, number] => [(a * S) / 3, (-b * S) / 3]), {
        nor: pts.map(nor),
        // Drawn in where it is sewn.
        tint: four.map(([a, b]) => c.shade(tint, a % 2 && b % 2 ? 1.12 : a % 2 || b % 2 ? 0.86 : 0.72)),
        glow: pts.map(([, y]) => 0.36 + Math.min(0.16, y * 0.03)),
      });
      // Big stitches, by somebody with small hands.
      if (pts[0][0] > 8 && pts[0][2] < 1) continue;
      const thread: Coat = { ...flat(c.shade(blend(tint, 0xffd8a0, 0.25), 0.9), 0.3) },
        lift = (p: P, q: P, t: number, side: P): P => [c.mix(p[0], q[0], t) + side[0], c.mix(p[1], q[1], t) + 0.035, c.mix(p[2], q[2], t) + side[2]];
      for (const t of [0.45]) {
        // Across the seam, as one sews two pieces together.
        if (i % 2 === 0 && i) m.quad(lift(pts[3], pts[0], t + 0.05, [-0.13, 0, 0]), lift(pts[3], pts[0], t + 0.1, [0.13, 0, 0]), lift(pts[3], pts[0], t + 0.05, [0.13, 0, 0]), lift(pts[3], pts[0], t, [-0.13, 0, 0]), thread);
        if (j % 2 === 0 && j) m.quad(lift(pts[3], pts[2], t, [0, 0, 0.13]), lift(pts[3], pts[2], t + 0.05, [0, 0, 0.13]), lift(pts[3], pts[2], t + 0.1, [0, 0, -0.13]), lift(pts[3], pts[2], t + 0.05, [0, 0, -0.13]), thread);
      }
    }
}

/** The quilt from inside: puffed between its seams, and paler where there is less of it. */
function tent(m: Mason, r: ShapeKit) {
  const hid = hidden(0xb89468),
    // Six pieces to a wall, three high, each of one cloth to its very edge: from over there that is what one sees.
    S = 34.88 / 6,
    HIGH = 19.2 / 3,
    puff = (a: number, b: number) => Math.sqrt(Math.abs(Math.sin((a * Math.PI) / S) * Math.sin((b * Math.PI) / HIGH))),
    gap: [number, number, number, number] = [-11, 6, 7.4, 16],
    look = (o: number) => (x: number, y: number, cx: number, cy: number): Look => {
      const p = puff(x, y),
        day = Math.max(0, y / 20);
      return [c.shade(blend(worn(Math.floor(cx / S) + o, Math.floor(cy / HIGH) + o * 2), 0xfff0c8, day * 0.16), 0.7 + p * 0.26), 0.36 + p * 0.12 + day * 0.24];
    },
    /** Sewn crosswise, as big as the pieces are: `at` gives a place on it, a little in front. */
    sewn = (at: (a: number, b: number) => P, ends: number, seams: number[], open: (a: number, b: number) => boolean) => {
      for (const s of seams)
        for (let t = -ends + 0.7; t < ends - 0.4; t += 2.1) {
          if (open(s, t)) continue;
          m.quad(at(s - 0.42, t - 0.24), at(s + 0.42, t + 0.06), at(s + 0.42, t + 0.24), at(s - 0.42, t - 0.06), flat(0xd89c68, 0.26));
        }
    };
  for (const [o, s] of (['n', 'e', 's', 'w'] as const).entries()) {
    if (s === 's') {
      r.wall(s, hid, { to: gap[2] });
      r.wall(s, hid, { from: gap[3] });
    } else r.wall(s, hid, { reveal: s === 'e' ? hid : honey });
    hung(m, r, s, steps(-17.44, 17.44, 18), steps(0, 19.2, 9), look(o * 3), { out: (x, y) => puff(x, y) * 0.55 * Math.min(1, y / 3), ...(s === 's' && { hole: gap }) });
    onWall(r, m, s, (_, doors) => {
      const open = (x: number, y: number) => doors.some((d) => Math.abs(x - d.x) < d.w / 2 + 1 && y > d.y - 0.8 && y < d.y + d.h + 0.9) || (s === 's' && x > gap[0] - 1 && x < gap[1] + 1 && y > gap[2] - 0.9 && y < gap[3] + 0.9) || y < 0.4 || y > 18.6;
      sewn((a, b) => [a, b, 0.1], 19, [-2, -1, 0, 1, 2].map((i) => i * S), open);
      // The other way they lean the other way, so as to be seen from their front.
      for (const y of [HIGH, HIGH * 2])
        for (let x = -16.8; x < 17; x += 2.1) if (!open(x, y)) m.quad([x - 0.06, y - 0.42, 0.135], [x + 0.12, y - 0.42, 0.135], [x + 0.36, y + 0.42, 0.135], [x + 0.18, y + 0.42, 0.135], flat(0xd89c68, 0.26));
    });
  }
  onWall(r, m, 's', () => {
    for (const [a, b] of [[-18, gap[0]], [gap[1], 18]]) m.quad([a, gap[2], 0], [b, gap[2], 0], [b, gap[3], 0], [a, gap[3], 0], hid);
    const sky = ramp([[7, 0xfff0c0], [10, 0xffe8c8], [13, 0xd4e8f0], [16.4, 0x9cd0f0]], blend);
    for (let i = 0; i < 5; i++) {
      const [p, q] = [c.mix(7, 16.4, i / 5), c.mix(7, 16.4, (i + 1) / 5)];
      m.quad([-11.6, p, -0.34], [6.6, p, -0.34], [6.6, q, -0.34], [-11.6, q, -0.34], { tex: 'plain', solid: false, cell: 99 }, undefined, { tint: [sky(p), sky(p), sky(q), sky(q)], glow: [1.15, 1.15, 1.1, 1.1] });
    }
    // Bound all round, like the edge of any quilt.
    const [a, b, p, q] = gap;
    c.tube(m, [[a, p, 0.1], [b, p, 0.1], [b, q, 0.1], [a, q, 0.1], [a, p, 0.1]], 0.36, { tex: 'roving', tint: 0xf8b4a0, solid: false, cell: 99, glow: 0.3 }, { n: 7, caps: false });
    m.clip((a + b) / 2, p, -0.3, b - a, q - p, 0.4, 'stone');
  });
  const far = silhouettes(m, r, 1.05, -0.28);
  far.band('s', [[-11, 7.4, 9.4], [-7, 7.4, 10.6], [-3, 7.4, 9.6], [1, 7.4, 10.2], [6, 7.4, 9]], 0xd8dca8);
  far.band('s', [[-11, 7.4, 8.4], [-5, 7.4, 8.9], [0, 7.4, 8.6], [6, 7.4, 9.4]], 0xb4cc98);
  // Overhead it sags between the walls, and the day comes through.
  const N = 18,
    over = (i: number, j: number): P => {
      const [x, z] = [-17.5 + (i * 35) / N, -17.5 + (j * 35) / N];
      return [x, 19.2 - 1.6 * (1 - (x / 17.5) ** 2) * (1 - (z / 17.5) ** 2) - Math.sqrt(Math.abs(Math.sin((i * Math.PI) / 3) * Math.sin((j * Math.PI) / 3))) * 0.5, z];
    };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const four: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]],
        tint = worn(Math.floor(i / 3) + 2, Math.floor(j / 3) + 5),
        mid = (a: number, b: number) => (a % 3 && b % 3 ? 1 : a % 3 || b % 3 ? 0.88 : 0.78);
      m.quad(...(four.map(([a, b]) => over(a, b)) as [P, P, P, P]), { tex: 'roving', solid: false, cell: 99 }, four.map(([a, b]): [number, number] => [a * 0.7, b * 0.7]), { tint: four.map(([a, b]) => c.shade(blend(tint, 0xfff0c4, 0.26), mid(a, b))), glow: four.map(([a, b]) => 0.5 + mid(a, b) * 0.34) });
    }
  r.ceiling(hid);
}

/** Somebody's front door: round, with a roll of cloth about it and the light on. `s` across. */
function home(m: Mason, r: ShapeKit, x: number, y: number, z: number, s: number, yaw: number, tint: number, lit: boolean) {
  m.at(x, y, z, yaw, () => {
    const disc = (R: number, o: number, h = 0): P[] => Array.from({ length: 11 }, (_, i): P => [Math.sin((-i / 11) * Math.PI * 2) * R, s * 0.45 + h + Math.cos((-i / 11) * Math.PI * 2) * R, o]);
    m.poly(disc(s * 0.5, 0.05), flat(lit ? 0xb4582c : 0x5c3038, lit ? 0.7 : 0.4));
    if (lit) m.poly(disc(s * 0.32, 0.07, -s * 0.06), flat(0xffc058, 1.7));
    c.tube(m, c.ring(0, s * 0.45, 0.06, s * 0.54, { up: true, n: 13 }), s * 0.14, { tex: 'roving', tint, solid: false, cell: 99, glow: 0.34 }, { n: 5, caps: false });
  });
  if (lit) r.halo(x + Math.sin(yaw) * 0.3, y + s * 0.45, z + Math.cos(yaw) * 0.3, 0xffb050, s * 3.2, 0.8, 0.12);
}

/** 36 x 20 x 36. In at the west, y 0; out at the east, y 8. */
export function warrens(m: Mason, r: ShapeKit) {
  frame(m, r, 0x856558);
  line(m, r, warrenAt);
  r.daylight();
  tent(m, r);
  ground(m);
  // The shelf by the east door, hollow underneath: the hole a little too big for a Nib.
  m.box(13, 7.38, -8.5, 8.8, 0.62, 17.7, honey, 'en');
  for (let i = 0; i < 14; i++) m.box(12.96, 7.9, -17.35 + (i + 0.5) * 1.264, 8.96 + ((i * 5) % 3) * 0.05, 0.115, 1.2, { ...honey, tint: c.shade(0xffe0ac, 0.9 + ((i * 7) % 5) * 0.03), solid: false, cell: 99 }, 'be');
  m.box(8.5, 5.4, -5.4, 0.4, 2.2, 11.6, { ...honey, tint: 0xc89474 }, 'tb');
  m.box(8.9, 0.95, -14.2, 0.9, 6.65, 6.3, { tex: 'roving', tint: 0xa8604c, solid: 'cloth', cell: 2, glow: 0.2 }, 'n');
  // Its hem: the one red thing in here, piped in cream, and lit from the lair behind it.
  const hem = (R: number, x: number): P[] => Array.from({ length: 13 }, (_, i): P => [x, Math.max(0.02, 1.18 * R * Math.sin((i / 12) * Math.PI) ** 0.8), -14 - 1.36 * R * Math.cos((i / 12) * Math.PI)]);
  c.tube(m, hem(1, 8.36), 0.27, { tex: 'roving', tint: 0xff5030, solid: false, cell: 99, glow: 1.15 }, { n: 7 });
  c.tube(m, hem(1.17, 8.24), 0.05, { tex: 'plain', tint: 0xffe8b8, solid: false, cell: 99, glow: 1 }, { n: 5 });
  r.halo(8.1, 0.9, -14, 0xff5030, 4.6, 0.4, 0.1);
  for (const z of [-11, -5.4, 0.2]) m.box(16, 0, z, 0.8, 7.6, 0.8, { ...honey, tint: 0xb48468 }, 'bt');
  // Over the boards and out at the east it is the same quilt still.
  cuff(m, -1, { at: (u, v, y) => [18 + u, 8 + y, v - 0.7], under: (_, v) => (v < 1 ? 0.06 : 0), trodden: 0x8c5a4c, glow: 0.42, wall: (y) => [c.shade(blend(0xd89c68, 0xfff0c8, y * 0.012), 0.86), 0.5] });
  // A valance along its edge, in points.
  for (let i = 0; i < 9; i++) {
    const z = -11 + i * 1.3;
    if (warrenAt(8.4, z + 0.6) < 6.6) m.quad([8.26, 6.5, z + 0.66], [8.26, 6.5, z + 0.64], [8.26, 7.5, z], [8.26, 7.5, z + 1.24], { ...flat(piece(i, 2), 0.4), double: true });
  }
  r.mark('pocket', 13.6, 0.4, -14);
  for (const [i, [x, z, yaw, s]] of ([[-9, -3.4, 0, 1.1], [-3, 6.6, 0, 1], [-13.6, 7, 0.4, 0.9], [-4.6, -9, -1.5, 1], [3.6, 10.4, -0.4, 1.1]] as const).entries()) {
    home(m, r, x, warrenAt(x, z), z, s, yaw, [0xf48c78, 0x8cb4e4, 0xffc85c, 0xf4a0b4, 0x9ccc8c][i], false);
    r.mark('den', x, warrenAt(x, z) + 0.1, z, yaw);
  }
  // And further up, where they sleep: too high to see into, and somebody is in.
  for (const [i, [x, z, s]] of ([[-6, -5.6, 0.6], [-10.4, -5.2, 0.5], [-12.2, -7, 0.7], [-1.4, 5.2, 0.5], [-5.2, 4.4, 0.6], [-6.6, 1.6, 0.5], [-13.6, 5.2, 0.45], [-1.8, 10.8, 0.55], [2.6, 11.4, 0.5], [-1.8, -9.6, 0.7], [3, -9.4, 0.6], [-2.8, -11.8, 0.5], [2, 2.6, 0.7], [4.4, 3, 0.55], [6.4, 3.4, 0.65], [0.6, 1.4, 0.5]] as const).entries()) {
    const [a, b] = [warrenAt(x + 0.3, z) - warrenAt(x - 0.3, z), warrenAt(x, z + 0.3) - warrenAt(x, z - 0.3)];
    if (Math.hypot(a, b) < 0.12) continue;
    home(m, r, x, warrenAt(x, z) - s * 0.14, z, s, Math.atan2(-a, -b), piece(i, 4), i % 4 !== 3);
  }
  r.mark('jaw', 3, warrenAt(3, -14), -14, -1);
  k.light(m, r, -15, 0, 11, { kind: 'post', tint: 0x8c6c5c });
  k.light(m, r, 14.2, 8, -7.4, { kind: 'post', tint: 0x8c6c5c });
  for (const [x, z] of [[-12.4, 11.6], [-6.4, 8.8], [1.6, 7], [-6.4, -1.8]] as const) k.light(m, r, x, warrenAt(x, z), z, { kind: 'post', h: 1.1, size: 0.6, tint: 0x8c6c5c, color: 0xffb050, power: 2.6, reach: 8 });
  m.lamp(-4, 16, 0, 0xffe4bd, 28, 1.74);
  m.lamp(2, 11, 13, 0xffe8b4, 22, 2.25);
  m.lamp(6.8, 1.2, -14, 0xff9050, 6, 2.4);
  for (const p of [[-15.4, 14.3], [-8, 11], [-6, 1], [0, -4], [5, -4], [9.4, -2.2]] as [number, number][]) r.mark('farthing', p[0], p[0] > 8 ? 8.2 : warrenAt(...p), p[1]);
  // The last they show is the lip: from there one sees who lives next door.
  for (const [u, v] of [[-5.4, 1.6], [-1.4, 2.6]]) r.mark('farthing', 18 + u, 8.12 + cuffAt(u, v), v - 0.7);
}
