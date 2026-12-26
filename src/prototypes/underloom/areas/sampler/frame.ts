/** The things that are ten times too big: the wall with one window, the needle and its thread, the horizon. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { palettes } from '../palettes';
import { farCard, giants, passing } from '../../look/horizon';
import { glow } from '../../look/glow';
import { random } from '../../look/paint';
import { dreaming } from './folds';
import { curve, floorWord, hang, hue, seam, slab, thread, v3, wallRuler, wallWord, type Yard } from './kit';
import * as plan from './plan';

/** Plan of the wall's face, south to north, seen from the yard: it bows away like a dam. */
const wallLine: [number, number][] = [[-66, 82], [-70, 58], [-73, 34], [-74.5, 10], [-74.5, -14], [-73, -38], [-69, -62], [-62, -84]];
const foot = -64,
  brow = 46;
export const windowAt = { seg: 3, y: 17.5 };

/** The wall's flat lengths: middle, the way each faces, and how long. In their frames +x runs north. */
export const bays = wallLine.slice(1).map(([bx, bz], i) => {
  const [ax, az] = wallLine[i];
  return { x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(-(bz - az), bx - ax), long: Math.hypot(bx - ax, bz - az) };
});
export function wall(y: Yard) {
  const { m } = y;
  const face: Coat = { tex: 'sm-wall', tint: 0x6d6679, uv: 8, cell: 9 };
  const trim: Coat = { tex: 'sm-wall', tint: 0x827a8d, uv: 8, cell: 12, foot: 0.4 };
  for (let i = 1; i <= bays.length; i++) {
    const { x, z, yaw, long } = bays[i - 1];
    m.at(x, 0, z, yaw, () => {
      const w = long / 2;
      // The wall leans back a little as it rises.
      const lean = (yy: number) => 5 * Math.max(0, -yy / 64) ** 1.5 - 1.5 * Math.max(0, yy / 46);
      const flat = (x0: number, x1: number, y0: number, y1: number, z0 = lean(y0), z1 = lean(y1)) =>
        m.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], face);
      const shelves = [foot, -32, -8, 8, 24, brow];
      for (let k = 1; k < shelves.length; k++) {
        const [y0, y1] = [shelves[k - 1], shelves[k]];
        if (i - 1 === windowAt.seg && k === 4) {
          // Four quads round a hole.
          const a = 0.9,
            lo = windowAt.y,
            hi = lo + 2.5,
            z = (lean(y0) + lean(y1)) / 2;
          flat(-w, -a, y0, y1, z, z);
          flat(a, w, y0, y1, z, z);
          flat(-a, a, y0, lo, z, z);
          flat(-a, a, hi, y1, z, z);
          room(y, a, lo, hi, z);
        } else flat(-w, w, y0, y1);
        // Every lift of concrete ends in a drip ledge. On two of them one is wide enough to walk on, nearly all the way.
        const step = k === 3 && (i === 3 || i === 4);
        if (step && i === 3) {
          m.box(-5, y1 - 0.5, lean(y1), 14, 0.8, 2.7, trim, 'n');
          m.box(8.6, y1 - 0.5, lean(y1), 6.9, 0.8, 2.7, trim, 'n');
        } else if (step) {
          m.box(0, y1 - 0.5, lean(y1), long, 0.8, 2.7, trim, 'n');
          m.box(-w, y1 - 0.44, lean(y1) + 1.7, 5.4, 0.74, 3.6, trim, 'n');
        } else if (k < shelves.length - 1) m.box(0, y1 - 0.5, lean(y1) + 0.1, long + 0.4, 0.8, 0.9, trim, 'n');
      }
      m.box(0, brow, lean(brow) - 1, long + 0.6, 1.6, 4, trim, 'n');
      for (let k = 0; k < 4; k++) m.box(-w + (k + 0.5) * (long / 4), brow + 1.6, lean(brow) - 0.4, 1.7, 2.6, 1.7, trim, 'b');
      // Buttress over the joint, thick below and almost flush at the brow.
      const pier = (y0: number, y1: number, f0: number, f1: number) => {
        const [l, r, k] = [-w - 1.2, -w + 1.2, -4],
          c: Coat = { ...trim, cell: 14, foot: 0 };
        m.quad([l, y0, f0], [r, y0, f0], [r, y1, f1], [l, y1, f1], c);
        m.quad([r, y0, f0], [r, y0, k], [r, y1, k], [r, y1, f1], c);
        m.quad([l, y0, k], [l, y0, f0], [l, y1, f1], [l, y1, k], c);
      };
      pier(foot, -6, 8, 2.2);
      pier(-6, 24, 2.2, 1.1);
      pier(24, brow + 1.6, 1.1, 0.2);
      m.box(-w, 23.4, 0.6, 2.8, 1.1, 2, trim, 'n');
    });
  }
  mending(y);
  // A crack from the brow, sewn shut long ago with something oxblood.
  const c = bays[4];
  m.at(c.x, 0, c.z, c.yaw, () => {
    const r = random(12),
      pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) pts.push([-3 + i * 0.35 + (r() - 0.5) * 2.2, 44 - i * 2.3]);
    const z = (yy: number) => 0.06 - 1.5 * Math.max(0, yy / 46) + 0.05;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1],
        [x1, y1] = pts[i],
        a = 0.35 * (1 - i / 20),
        dark: Coat = { tint: 0x1d1924, solid: false, cell: 9 };
      m.quad([x1 - a, y1, z(y1)], [x1 + a, y1, z(y1)], [x0 + a, y0, z(y0)], [x0 - a, y0, z(y0)], dark);
      if (i % 2 && i < 15) {
        const cy = (y0 + y1) / 2,
          cx = (x0 + x1) / 2,
          l = 2.4 + r() * 0.8;
        thread(m, [v3(cx - l, cy - 0.5, z(cy) - 0.2), v3(cx - l * 0.7, cy - 0.35, z(cy) + 0.5), v3(cx + l * 0.7, cy + 0.35, z(cy) + 0.5), v3(cx + l, cy + 0.5, z(cy) - 0.2)], 0.32, { tint: hue.dye }, 5);
      }
    }
  });
  // Its gauge: forty metres of bone, and a number somebody must have needed.
  const g = bays[2];
  m.at(g.x, 0, g.z, g.yaw, () => {
    for (let k = 0; k < 3; k++) wallRuler(m, [7 + k * 0.42, -8, 0.42], [1, 0], 40);
    wallWord(m, '40', 2.4, 27, 0.1, 6.5, 0, 0x4a4356);
  });
}
/** The way up to the window: a gangway that stops short, rungs, a ledge, and a drainpipe. */
function mending(y: Yard) {
  const { m } = y,
    iron: Coat = { tex: 'iron', tint: 0x8d8696, uv: 2, cell: 4, solid: false };
  seam(m, [plan.apron.x - plan.apron.w / 2, 0, 31], [-60, 0, 31], 2.6);
  hang(m, [[-59.8, 0, 29.9], [-59.8, 0, 32.1]]);
  slab(m, -68.8, 0, 31, 9.4, 4.4, { h: 1.6, cell: 3 });
  hang(m, [[-64.4, 0, 29.2], [-64.4, 0, 32.8]]);
  const a = bays[2];
  m.at(a.x, 0, a.z, a.yaw, () => {
    for (const h of [2.3, 4.5, 6.7]) {
      m.bar([-10.4, h, 2.1], [-7.4, h, 2.1], 0.06, iron, 6);
      m.hold([-10.3, h, 2.1], [-7.5, h, 2.1]);
      for (const s of [-10.2, -7.6]) m.bar([s, h, 2.1], [s, h, -0.2], 0.05, iron, 5);
    }
  });
  const b = bays[windowAt.seg];
  m.at(b.x, 0, b.z, b.yaw, () => {
    m.bar([2.5, 8.3, 0.55], [2.5, 21.5, 0.55], 0.09, { ...iron, tex: 'verdigris', tint: 0x7fa598 }, 6);
    m.hold([2.5, 8.5, 0.55], [2.5, 20.6, 0.55]);
    for (const h of [10, 14, 18, 21.4]) m.box(2.5, h, 0.2, 0.34, 0.16, 0.8, iron);
  });
}
/** A room for one, in the biggest wall in the world. Local frame of its wall segment. */
function room(y: Yard, a: number, lo: number, hi: number, z: number) {
  const { m } = y,
    inside: Coat = { tex: 'plaster', tint: 0xb79a80, uv: 4, cell: 1.2 };
  const back = z - 3.2;
  m.quad([-a, lo, back], [-a, lo, z], [-a, hi, z], [-a, hi, back], inside);
  m.quad([a, lo, z], [a, lo, back], [a, hi, back], [a, hi, z], inside);
  m.quad([-a, lo, z], [a, lo, z], [a, lo, back], [-a, lo, back], { tex: 'plank', tint: 0x8d7558, solid: 'wood', cell: 1.2 });
  m.quad([-a, hi, back], [a, hi, back], [a, hi, z], [-a, hi, z], inside);
  m.quad([-a, lo, back], [a, lo, back], [a, hi, back], [-a, hi, back], inside);
  m.box(0, lo - 0.3, z + 0.35, 2.6, 0.3, 1.3, { tex: 'sm-wall', tint: 0xc9c2cc, uv: 8, cell: 1.5 });
  for (const s of [-1, 1]) m.box(s * 1.05, lo, z + 0.12, 0.3, hi - lo + 0.3, 0.35, { tex: 'plank', tint: 0x9a8f98, uv: 4, solid: 'wood', cell: 2 }, 'b');
  m.box(0, hi, z + 0.12, 2.4, 0.3, 0.5, { tex: 'plank', tint: 0x6b5f68, solid: 'wood', cell: 2 });
  // Somebody's chair, somebody's cup.
  m.box(0.45, lo, back + 0.5, 0.45, 0.45, 0.45, { tex: 'plank', tint: 0x7b6250, solid: 'wood', cell: 1 }, 'b');
  m.box(0.45, lo + 0.45, back + 0.3, 0.45, 0.6, 0.06, { tex: 'plank', tint: 0x7b6250, solid: 'wood', cell: 1 }, 'b');
  m.lamp(-0.2, hi - 0.5, z - 1.5, 0xffb765, 7, 1);
  const g = glow(m.world(0, (lo + hi) / 2, z + 0.4), 0xffc98a, 6, 0.8);
  m.group.add(g);
}

/** Frame whose +Y runs from the needle's point to its eye, +Z leaning up. */
export function needleFrame() {
  const a = new T.Vector3(...plan.needle.tip),
    b = new T.Vector3(...plan.needle.eye),
    y = b.clone().sub(a),
    long = y.length();
  y.normalize();
  const x = new T.Vector3(0, 1, 0).cross(y).normalize().negate(),
    z = x.clone().cross(y).normalize();
  if (z.y < 0) {
    z.negate();
    x.negate();
  }
  return { matrix: new T.Matrix4().makeBasis(x, y, z).setPosition(a), long, up: z, along: y };
}
const eye = { from: 112, to: 128, gap: 1.35 };
/** Along-the-needle point on its upper face. */
export const onNeedle = (t: number, off = 0) => {
  const f = needleFrame();
  return new T.Vector3(0, t, girth(t) * Math.cos(Math.PI / 10) + off).applyMatrix4(f.matrix);
};
const girth = (t: number) => (t < 40 ? 0.12 + 2.3 * Math.sin((Math.min(1, t / 40) * Math.PI) / 2) : 2.42 + (t - 40) * 0.006);

export function needle(y: Yard) {
  const { m } = y,
    f = needleFrame(),
    n = 10;
  const steel: Coat = { tex: 'sm-steel', tint: 0xb9b8c8, uv: 5, cell: 7, solid: 'metal' };
  m.with(f.matrix, () => {
    // One facet of the ten faces straight up: it can be walked, if you don't look down.
    const ring = (t: number): P[] =>
      Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5) / n) * Math.PI * 2;
        return [Math.sin(a) * girth(t), t, Math.cos(a) * girth(t)];
      });
    const skin = (a: P[], b: P[], coat = steel) => a.forEach((p, i) => m.quad(p, a[(i + 1) % a.length], b[(i + 1) % a.length], b[i], coat));
    const stops = [0, 6, 14, 26, 40, 58, 76, 94, eye.from];
    for (let k = 1; k < stops.length; k++) skin(ring(stops[k - 1]), ring(stops[k]));
    m.poly(ring(eye.from), steel);
    // The eye: two prongs that part and meet again.
    const prong = (s: number, t: number, gap: number, r: number): P[] =>
      Array.from({ length: 7 }, (_, i): P => {
        const a = (i / 6) * Math.PI;
        return [s * (gap + Math.sin(a) * (r - gap * 0.62)), t, s * Math.cos(a) * r * 0.86];
      });
    const shape: [number, number, number][] = [[eye.from - 0.5, 0.95, 2.75], [eye.from + 2.6, eye.gap, 3.2], [(eye.from + eye.to) / 2, eye.gap * 1.12, 3.35], [eye.to - 2.6, eye.gap, 3.1], [eye.to + 0.6, 0.02, 2.5]];
    for (const s of [-1, 1])
      for (let k = 1; k < shape.length; k++) {
        const a = prong(s, ...shape[k - 1]),
          b = prong(s, ...shape[k]);
        skin(a, b);
      }
    const cap = (t: number, r: number): P[] => Array.from({ length: n }, (_, i) => [Math.sin(((i + 0.5) / n) * Math.PI * 2) * r, t, Math.cos(((i + 0.5) / n) * Math.PI * 2) * r * 0.86]);
    m.poly(cap(eye.to + 0.4, 2.55).reverse(), steel);
    skin(cap(eye.to + 0.4, 2.55), cap(eye.to + 3, 2.1));
    skin(cap(eye.to + 3, 2.1), cap(eye.to + 4.8, 0.9));
    m.poly(cap(eye.to + 4.8, 0.9), steel);
    // Lashings, to count the climb by. Not solid: on a slope this steep the feet would catch on every turn.
    for (const t of [55, 71, 88, 104]) {
      const g = girth(t) + 0.02;
      for (let k = 0; k < 4; k++) {
        const pts = Array.from({ length: 13 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return v3(Math.sin(a) * (g + 0.06), t + k * 0.34 + i * 0.026, Math.cos(a) * (g + 0.06));
        });
        thread(m, pts, 0.19, { tint: hue.dye }, 5);
      }
    }
  });
  // The thread it carries: through the eye, down past the wall, and into the dashes of the Running Stitch.
  const mid = new T.Vector3(0, (eye.from + eye.to) / 2 + 3.4, 0).applyMatrix4(f.matrix);
  const far = mid.clone().addScaledVector(f.up, 9),
    near = mid.clone().addScaledVector(f.up, -7);
  thread(m, curve([[far.x + 34, 96, far.z - 30], [far.x + 9, far.y + 3, far.z - 4], [mid.x, mid.y, mid.z], [near.x, near.y - 5, near.z + 2], [-56, 24, -66], [-51, -7, -61], [plan.dashes.x, -5.4, plan.dashesEnd - 3]], 26), 0.85, { tint: hue.dye, cell: 8 }, 7);
}
/** The Linen: the one slab still covered, and where the needle has gone through it. */
export function linen(y: Yard) {
  const { m } = y,
    l = plan.linen,
    cloth: Coat = { tex: 'cloth', tint: 0xe6dccb, uv: 1.5, cell: 2.5, solid: 'cloth' };
  slab(m, l.x, l.y - 0.06, l.z, l.w, l.d, { h: 4 });
  hang(m, [[l.x + 7, l.y, l.z + 6], [l.x - 7, l.y, l.z + 6], [l.x + 7, l.y, l.z - 6]]);
  seam(m, [plan.knot.x + 9, plan.knot.y, plan.knot.z - plan.knot.d / 2], [plan.knot.x + 9, l.y, l.z + l.d / 2], 3);
  m.box(l.x, l.y - 0.06, l.z, l.w - 0.8, 0.07, l.d - 0.8, cloth, 'b');
  for (const [x, z, w, a] of [[l.x, l.z + l.d / 2 + 0.05, l.w - 0.8, 0], [l.x, l.z - l.d / 2 - 0.05, l.w - 0.8, Math.PI], [l.x + l.w / 2 + 0.05, l.z, l.d - 0.8, Math.PI / 2], [l.x - l.w / 2 - 0.05, l.z, l.d - 0.8, -Math.PI / 2]])
    m.at(x, l.y - 1.3, z, a, () => {
      m.quad([-w / 2, 0, 0.06], [w / 2, 0, 0.06], [w / 2, 1.32, 0], [-w / 2, 1.32, 0], { ...cloth, tint: 0xcfc4b6, solid: false, double: true });
      m.quad([-w / 2, -0.35, 0.08], [w / 2, -0.35, 0.08], [w / 2, 0.02, 0.08], [-w / 2, 0.02, 0.08], { tex: 'fringe', tint: 0xb06a62, uv: 0.5, solid: false });
    });
  // Where the steel goes in, the weave is dragged after it.
  const f = needleFrame(),
    t = (l.y - plan.needle.tip[1]) / f.along.y,
    c = new T.Vector3(...plan.needle.tip).addScaledVector(f.along, t),
    g = girth(t),
    slant = 1 / f.along.y,
    yaw = Math.atan2(f.along.x, f.along.z);
  m.at(c.x, l.y, c.z, yaw, () => {
    const rim = (a: number, k: number): P => [Math.sin(a) * g * k, 0, Math.cos(a) * g * slant * k];
    const n = 18;
    m.poly(Array.from({ length: n }, (_, i): P => { const p = rim((i / n) * Math.PI * 2, 1.12); return [p[0], 0.03, p[2]]; }), { tint: 0x1d1924, solid: false, cell: 9 });
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2,
        d = 0.11,
        far = 1.7 + (i % 3) * 0.28,
        [p, q, o] = [rim(a - d, 1.1), rim(a + d, 1.1), rim(a, far)],
        h: P = [rim(a, 1.06)[0], 0.42, rim(a, 1.06)[2]];
      m.tri([p[0], 0.02, p[2]], [o[0], 0.02, o[2]], h, { ...cloth, tint: 0xd4c8b8, solid: false });
      m.tri([o[0], 0.02, o[2]], [q[0], 0.02, q[2]], h, { ...cloth, tint: 0xf2e9da, solid: false });
    }
  });
  floorWord(m, 'MIND THE POINT', l.x + 4.6, l.y + 0.012, l.z + 5, 0.42, Math.PI, hue.ox);
}
/** Where the needle's eye is, for the bell that hangs in it. */
export const needleEye = () => new T.Vector3(0, (eye.from + eye.to) / 2, 0).applyMatrix4(needleFrame().matrix);

/** Lower slabs, hanging tails and pale giants, for depth. */
export function depths(y: Yard) {
  const { m } = y,
    far = palettes.sampler.far;
  // Older cloth, further down.
  slab(m, -4, -58, 24, 46, 30, { h: 6, cell: 12, blind: true });
  slab(m, 46, -74, 52, 36, 50, { h: 7, cell: 14, blind: true });
  slab(m, -30, -80, -30, 50, 26, { h: 7, cell: 14, blind: true });
  slab(m, 84, -40, -30, 22, 40, { h: 5, cell: 12, blind: true });
  // One slab nobody has hung straight.
  const tilt = new T.Matrix4().compose(v3(86, 16, -34), new T.Quaternion().setFromEuler(new T.Euler(0.2, 0.5, 0.42)), v3(1, 1, 1));
  m.with(tilt, () => {
    slab(m, 0, 0, 0, 34, 56, { h: 6, cell: 9 });
  });
  const add = (o: T.Object3D) => m.group.add(o);
  // The horizon: heddle frames and shafts of a loom that has other business.
  add(farCard({ at: v3(-40, -60, -250), width: 270, height: 205, color: far, px: 640, fade: 0.3 }, giants.heddles));
  if (!dreaming(m)) add(farCard({ at: v3(230, -70, -120), width: 170, height: 255, color: 0xc6c3d4, px: 320, fade: 0.35 }, giants.bobbin));
  add(
    farCard({ at: v3(120, -50, 240), width: 240, height: 170, color: far, px: 384, fade: 0.35 }, (c, w, h) => {
      for (const [x, y0, ww] of [[0.05, 0.3, 0.12], [0.2, 0.12, 0.09], [0.31, 0.42, 0.2], [0.55, 0.22, 0.08], [0.66, 0.36, 0.14], [0.85, 0.06, 0.07]] as const) {
        c.fillRect(w * x, h * y0, w * ww, h);
        c.fillRect(w * (x - 0.012), h * y0, w * (ww + 0.024), h * 0.03);
      }
      c.fillRect(0, h * 0.55, w, h * 0.02);
    }),
  );
  // And, now and then, what all those threads are for.
  // (In the dream one flies out to where it passes, and it is only a drawing.)
  if (dreaming(m)) return;
  const shuttle = passing(v3(-260, 34, -190), v3(260, 58, -170), 90, far, 95);
  add(shuttle.mesh);
  y.every.push((dt) => shuttle.update(dt));
}
