import { type casting, orange, pale, steel } from './casting';
import { center, clearance, height, hurdles, shutterDepth, shutters, track, type Slab } from './course';
import type { createFlora } from './flora';

type Forms = ReturnType<typeof casting>;
type Plants = ReturnType<typeof createFlora>;
type Point = [number, number, number];
const iron = 0x273b40,
  seal = 0x17262a,
  zinc = 0x99a9a6,
  silver = 0xcbd1c9,
  skin = 0xd5d9ce;

// Offsets are across, above and down the sheared prism in CollisionWorld.
// In particular the back of each gate is lower than its upstream face.
function frame(forms: Forms, s: Slab, d: number, depth: number) {
  const { rock, trim, markings } = forms.at(d);
  const p = (u: number, v: number, t: number): Point => [center(s, d + t) + u, height(s, d + t) + v, -d - t];
  function box(
    u: number,
    top: number,
    w: number,
    h: number,
    from: number,
    to: number,
    color: number,
    batch = trim,
  ) {
    const len = Math.abs(to - from);
    const [x, y, z] = p(u, top, Math.min(from, to));
    batch.box(x, y, z - len / 2, w, h, len, color, s.dx * len, s.dy * len);
  }
  function end(sign: number) {
    const t = (a: number) => (sign === 1 ? a : depth - a);
    const q = (u: number, v: number, a: number) => p(sign * u, v, t(a));
    const plate = (u: number, v: number, w: number, h: number, a: number, b: number, color: number) =>
      box(sign * u, v, w, h, t(a), t(b), color);
    function arrow(u: number, v: number, reach: number, rise: number, stroke: number) {
      for (const side of [-1, 1]) {
        const a = reach * side;
        markings.face(
          q(u, v, 0),
          q(u + a, v + rise, 0),
          q(u + a, v + rise + stroke, 0),
          q(u, v + stroke, 0),
          pale,
          1.85,
          1.85,
          undefined,
          [
            0.5,
            0.392,
            0.5 + a / 3.15,
            0.392 + rise / 3.15,
            0.5 + a / 3.15,
            0.392 + (rise + stroke) / 3.15,
            0.5,
            0.392 + stroke / 3.15,
          ],
        );
      }
    }
    return { q, plate, arrow };
  }
  return { rock, trim, markings, p, box, end };
}

type Frame = ReturnType<typeof frame>;

// Flush fasteners on contact surfaces go into the existing offset batch.
function hex({ markings }: Frame, at: (x: number, y: number) => Point, color: number, r = 0.024) {
  const vertex = (a: number) => at(r * Math.cos(a), r * Math.sin(a));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    markings.face(vertex(a), vertex(a + Math.PI / 3), vertex(a + (2 * Math.PI) / 3), at(0, 0), color);
  }
}

export function machinery(forms: Forms, plants: Plants) {
  for (const h of hurdles) intake(forms, h);
  for (const d of shutters) shutter(forms, plants, d);
}

// The concrete abutments are plumb, even on the steeper courses. Leave a
// rebate in each for the steel channel and its two independent anchor shoes.
function pier({ rock, trim, p }: Frame, edge: number, side: number) {
  const [x, y, z] = p(side * (edge + 0.02), 0, 0);
  const mid = z - shutterDepth / 2;
  const axis = (u: number) => x + side * u;
  rock.box(axis(1), y - 0.89, mid, 2, 160 - 5.94 - 0.89, 3.3, pale, 0, 0, 0.22);
  rock.box(axis(1.26), y + 5.52, mid, 1.48, 6.41, 3.3, pale);
  rock.box(axis(1), y + 5.94, mid, 2, 0.42, 3.3, pale);
  trim.box(axis(0.289), y + 5.52, mid, 0.462, 6.41, 2.36, seal);
  trim.box(axis(0.037), y + 5.52, mid, 0.042, 6.41, 1.261, 0x5a7271);
  for (const face of [-1, 1]) {
    const a = (u: number, v: number, t: number): Point => [axis(u), y + v, mid + face * t];
    const part = (u: number, top: number, w: number, h: number, start: number, end: number, color: number) =>
      trim.box(axis(u), y + top, mid + (face * (start + end)) / 2, w, h, end - start, color);
    // Replaceable rubbing strips continue down below the deck. The heads
    // fastening each liner sit inside the inner face of the abutment.
    part(0.029, 5.52, 0.058, 6.41, 0.67, 0.847, zinc);
    part(0.035, 5.52, 0.046, 6.41, 0.906, 1.18, steel);
    for (const v of [-0.23, 0.28, 0.79, 4.96]) trim.pipe(a(0.008, v, 1.032), a(0, v, 1.032), 0.017, zinc, 6);
    part(0.26, 0.21, 0.52, 1.1, 1.18, 1.65, steel);
    part(0.26, 0.29, 0.51, 0.08, 1.18, 1.64, zinc);
    part(0.26, 5.52, 0.48, 0.21, 1.18, 1.63, steel);
    part(0.26, 5.31, 0.19, 5.02, 1.18, 1.54, steel);
    for (const t of [1.18, 1.48]) part(0.26, 5.31, 0.47, 5.02, t, t + 0.075, 0x61797a);
    part(0.12, 5.31, 0.087, 5.02, 1.555, 1.58, silver);
    for (const v of [0.58, 2.62, 4.99]) {
      part(0.27, v + 0.073, 0.5, 0.146, 1.555, 1.593, steel);
      for (const u of [0.12, 0.42]) {
        trim.pipe(a(u, v, 1.593), a(u, v, 1.599), 0.031, iron, 16);
        trim.pipe(a(u, v, 1.599), a(u, v, 1.616), 0.019, zinc, 6);
      }
    }
    // Short, high-contrast depth marks on the fixed guide, clear of the leaf.
    for (let i = 0; i < 9; i++) {
      const v = 0.88 + i * 0.158;
      part(0.366, v, i % 4 ? 0.081 : 0.164, 0.04, 1.555, 1.563, i % 4 ? pale : orange);
    }
  }
}

// The shaft stays level even on a sloping deck. Work in its local plane,
// so the incoming rope is vertical and tangent to the last turn on the drum.
function hoist({ trim, end }: Frame, sign: number, edge: number) {
  const { q, plate } = end(sign);
  const [x, y, z] = q(0, 3.6, 0.306);
  const shaft = (u: number, dy = 0, out = 0): Point => [x + sign * u, y + dy, z + sign * out];
  const axle = (u: number, w: number, r: number, color: number, n = 24) =>
    trim.pipe(shaft(u - w / 2), shaft(u + w / 2), r, color, n);
  axle(0, 2 * edge - 0.48, 0.051, zinc);
  // Reduction box, finned motor and shaft couplings.
  plate(0, 3.976, 0.708, 0.049, 0.071, 0.592, zinc);
  plate(0, 3.927, 0.49, 0.52, 0.123, 0.553, 0x617b7c);
  axle(0, 0.424, 0.192, steel, 32);
  plate(0, 3.831, 0.442, 0.395, 0.087, 0.123, iron);
  plate(0, 3.822, 0.424, 0.377, 0.075, 0.087, 0x526a6b);
  plate(0, 3.76, 0.211, 0.105, 0.071, 0.075, 0xb6a678);
  for (const v of [3.728, 3.701, 3.686]) plate(-0.012, v, 0.14, 0.006, 0.07, 0.071, iron);
  for (const a of [-0.173, 0.173])
    for (const h of [3.784, 3.487]) trim.pipe(q(a, h, 0.075), q(a, h, 0.062), 0.014, zinc, 6);
  axle(0.563, 0.646, 0.142, 0x687e7c);
  for (const u of [-0.289, 0.309, 0.823]) axle(u, 0.067, 0.164, iron);
  for (let i = 0; i < 8; i++) axle(0.386 + 0.052 * i, 0.014, 0.16, zinc);
  for (const side of [-1, 1]) {
    // Inverted bearing foot, drop webs and split journal.
    const support = side * (edge - 0.406);
    plate(support, 3.976, 0.343, 0.042, 0.101, 0.573, zinc);
    for (const i of [-1, 1]) {
      plate(support + i * 0.081, 3.934, 0.038, 0.333, 0.247, 0.397, steel);
      axle(support + i * 0.124, 0.039, 0.104, zinc);
    }
    axle(support, 0.211, 0.143, steel);
    axle(support + side * 0.16, 0.04, 0.076, iron);
    plate(support, 3.606, 0.214, 0.029, 0.134, 0.51, 0x617b7c);
    // Recessed steel drum cheeks, wear lips and keyed hubs.
    const u = side * (edge - 1.05);
    axle(u, 0.328, 0.204, 0x55686b, 40);
    for (const i of [-1, 1]) {
      axle(u + i * 0.166, 0.027, 0.269, 0x627b7a, 40);
      axle(u + i * 0.168, 0.012, 0.272, zinc, 40);
      axle(u + i * 0.186, 0.019, 0.222, steel, 32);
      axle(u + i * 0.213, 0.053, 0.106, 0x80918d);
      axle(u + i * 0.249, 0.024, 0.076, iron);
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        const bolt = (b: number) => shaft(u + i * b, 0.155 * Math.cos(a), 0.155 * Math.sin(a));
        trim.pipe(bolt(0.195), bolt(0.207), 0.014, zinc, 6);
      }
    }
    // Feed 24 mm line through the rear of the outer cheek. Sweep the
    // free lead and its winding together to leave no cap at the tangent.
    const lead = u - side * 0.037;
    const line = 0x97a39e;
    const turns = 7.5,
      steps = 32,
      sections = 7;
    // Keep the clevis on the same plumb line on the skewed outfall gate.
    const seat = lead + sign * (x - q(0, 0, 0.09)[0]);
    const socket = (v: number) => q(seat, v, 0.09);
    const ring = (i: number) => {
      const a = (Math.max(i, 0) * 2 * Math.PI) / steps;
      const center = shaft(
        lead + (side * 0.027 * Math.max(i, 0)) / steps,
        i < 0 ? socket(2.816)[1] - y : Math.sin(a) * 0.216,
        Math.cos(a) * 0.216,
      );
      return Array.from({ length: sections }, (_, j) => {
        const b = (j * 2 * Math.PI) / sections;
        const normal: Point = [sign * Math.sin(b), Math.cos(b) * Math.sin(a), sign * Math.cos(b) * Math.cos(a)];
        const at: Point = [
          center[0] + normal[0] * 0.012,
          center[1] + normal[1] * 0.012,
          center[2] + normal[2] * 0.012,
        ];
        return { at, normal };
      });
    };
    let last = ring(-1);
    for (let i = 0; i <= turns * steps; i++) {
      const next = ring(i);
      for (let j = 0; j < sections; j++) {
        const k = (j + 1) % sections;
        trim.face(last[j].at, last[k].at, next[k].at, next[j].at, line, 1, 1, [
          last[j].normal,
          last[k].normal,
          next[k].normal,
          next[j].normal,
        ]);
      }
      last = next;
    }
    // Swaged socket pinned between paired lugs on the lifting plate.
    trim.pipe(socket(2.64), socket(2.846), 0.028, steel, 16);
    for (const h of [2.711, 2.819]) trim.pipe(socket(h), socket(h + 0.023), 0.033, zinc, 16);
    plate(seat, 2.815, 0.264, 0.541, 0.131, 0.152, 0x607677);
    for (const i of [-1, 1]) {
      plate(seat + i * 0.041, 2.694, 0.018, 0.31, 0.032, 0.131, steel);
      for (const h of [2.331, 2.761]) {
        const pin = (t: number) => q(seat + i * 0.089, h, t);
        trim.pipe(pin(0.131), pin(0.118), 0.013, zinc, 6);
      }
    }
    const pin = (du: number) => q(seat + du, 2.641, 0.09);
    trim.pipe(pin(-0.03), pin(0.03), 0.04, steel, 20);
    trim.pipe(pin(-0.064), pin(0.064), 0.021, silver, 16);
  }
}

function shutter(forms: Forms, plants: Plants, d: number) {
  const s = track(d),
    edge = s.width / 2,
    span = s.width + 2,
    depth = shutterDepth;
  const f = frame(forms, s, d, depth);
  const { rock, markings, p, box } = f;
  for (const side of [-1, 1]) pier(f, edge, side);
  box(0, 4.7, span, 0.64, 0, depth, pale, rock);
  box(0, 4.06, span, 0.9, 0.68, depth - 0.68, iron);
  box(0, 3.16, span, 3.16 - clearance - 0.084, 0.18, depth - 0.18, 0x748b8b);
  const bays = 6,
    pitch = (s.width + 0.04) / bays;
  for (const sign of [-1, 1]) {
    const { q, plate, arrow } = f.end(sign);
    plate(0, 4.06, span, 0.084, 0.038, 0.68, steel);
    plate(0, 3.22, span, 0.132, 0.146, 0.62, steel);
    plate(0, 2.26, span, 0.106, 0.034, 0.225, iron);
    // Pressed panels and the stiffening ribs behind the lift cables.
    for (let j = 0; j < bays; j++) {
      const u = (j - 2.5) * pitch;
      plate(u, 3.04, pitch - 0.14, 0.725, 0.148, 0.18, 0xb5c4be);
      if (j) {
        plate(u - pitch / 2, 3.088, 0.093, 0.828, 0.078, 0.18, steel);
        plate(u - pitch / 2, 3.088, 0.151, 0.828, 0.051, 0.078, zinc);
      }
    }
    hoist(f, sign, edge);
    // A continuous painted crash bar, with a separate rubber sealing edge.
    plate(0, 2.154, span, 2.154 - clearance - 0.084, 0, 0.18, orange);
    plate(0, clearance + 0.084, span, 0.084, 0, 0.28, seal);
    for (const i of [-1, 0, 1]) arrow(i * pitch * 2, 1.329, 0.59, 0.466, 0.232);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const u = side * (edge - 0.186 - 0.278 * j);
        const stripe = (a: number, v: number) => q(u + side * a, v, 0);
        markings.face(
          stripe(0, 1.264),
          stripe(0.139, 1.264),
          stripe(-0.143, 2.154),
          stripe(-0.282, 2.154),
          iron,
        );
      }
      for (const x of [0.5, 1.5, 2.16]) {
        const u = side * pitch * x;
        for (const y of [1.354, 2.064]) hex(f, (a, b) => q(u + a, y + b, 0), 0x964029);
      }
    }
  }
  // Close the underside at the clearance plane. Leave a narrow shadow
  // joint against the rails and each rubber edge.
  box(0, clearance + 0.084, span, 0.039, 0.28, depth - 0.28, iron);
  for (let j = 0; j < bays; j++) {
    const u = (j - 2.5) * pitch;
    box(u, clearance + 0.045, pitch - 0.114, 0.045, 0.3, depth - 0.3, zinc);
    if (j) {
      const rail = u - pitch / 2;
      box(rail, clearance + 0.045, 0.087, 0.045, 0.28, depth - 0.28, steel);
      for (const t of [0.442, depth / 2, depth - 0.442])
        hex(f, (a, b) => p(rail + a, clearance, t + b), zinc, 0.027);
    }
  }
  const [x, y, z] = p(0, 4.7, depth / 2);
  plants.meadow(x, y, z, s.width - 0.25, depth - 0.025, 0.47, s.dy);
  for (let i = 0; i < 6; i++)
    plants.vine(...p(-edge * 0.63 + 0.235 * i, 4.7, 0), 0.42 + 0.41 * Math.sin(d + i * 1.87) ** 2);
}

// The fan well is cut into the lid. A flared throat joins the square deck
// to the duct, with swept blades and a hub below a walkable, flush guard.
function fan(f: Frame, x: number, mid: number, width: number, len: number) {
  const { trim, p } = f;
  const n = 48,
    tau = Math.PI * 2,
    radius = 0.414 * Math.min(width, len);
  const radial = (a: number, r: number, v: number) => p(x + r * Math.cos(a), v, mid + r * Math.sin(a));
  function ring(outer: number, top: number, inner: number, low: number, color: number) {
    const vertex = (i: number, r: number, v: number) => {
      const a = (i * tau) / n;
      if (r > 0) return radial(a, r, v);
      const u = Math.cos(a),
        t = Math.sin(a),
        scale = 0.5 / Math.max(Math.abs(u), Math.abs(t));
      return p(x + width * scale * u, v, mid + len * scale * t);
    };
    for (let i = 0; i < n; i++)
      trim.face(
        vertex(i, outer, top),
        vertex(i + 1, outer, top),
        vertex(i + 1, inner, low),
        vertex(i, inner, low),
        color,
      );
  }
  ring(0, -0.034, 0, 0, zinc);
  ring(0, 0, radius + 0.093, 0, skin);
  ring(radius + 0.093, 0, radius + 0.067, 0, zinc);
  for (const sign of [-1, 1])
    for (const face of [-1, 1]) {
      const u = x + sign * (width / 2 - 0.089),
        t = mid + face * (len / 2 - 0.089);
      hex(f, (a, b) => p(u + a, 0, t + b), steel);
    }
  ring(radius + 0.067, 0, radius, 0, steel);
  ring(radius, 0, radius - 0.022, -0.019, silver);
  ring(radius - 0.022, -0.019, radius - 0.062, -0.224, iron);
  const boss = radius * 0.19;
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const sweep = (t: number, b: number) =>
      radial(a + 0.58 * t * t + b * (0.54 - 0.19 * t), radius * (0.145 + t * 0.769), -0.164 + b * 0.065);
    for (let j = 0; j < 5; j++) {
      const lo = j / 5,
        hi = (j + 1) / 5;
      trim.face(sweep(lo, 0), sweep(hi, 0), sweep(hi, 1), sweep(lo, 1), 0x748b89, 0.48, 1);
    }
    const arm = (r: number, w: number) => radial(a + w / r, r, -0.029);
    trim.face(arm(boss, -0.017), arm(radius, -0.017), arm(radius, 0.017), arm(boss, 0.017), steel);
  }
  ring(boss, -0.224, boss, -0.032, iron);
  ring(boss, -0.032, boss * 0.83, -0.013, zinc);
  ring(boss * 0.83, -0.013, boss * 0.49, -0.013, steel);
  for (let j = 0; j < n; j += 2) {
    const cap = (i: number) => radial((i * tau) / n, boss * 0.49, -0.013);
    trim.face(cap(j), cap(j + 1), cap(j + 2), p(x, -0.013, mid), zinc);
  }
  for (let j = 0; j < 6; j++) {
    const r = boss + ((radius - boss) * j) / 6;
    ring(r + 0.009, 0, r - 0.009, 0, zinc);
    ring(r - 0.009, 0, r - 0.009, -0.031, steel);
    ring(r + 0.009, -0.031, r + 0.009, 0, steel);
  }
}

function intake(forms: Forms, h: Slab) {
  const len = h.end - h.start,
    width = h.width,
    edge = width / 2,
    base = height(track(h.start), h.start) - h.y,
    count = width > 5 ? 3 : 1,
    pitch = (width - 0.52) / count,
    deck = Math.min(len - 0.58, pitch);
  const f = frame(forms, h, h.start, len);
  const { box, end, trim, rock, markings, p } = f;
  box(0, base + 0.151, width, 0.251, 0, len, 0xabb8b4, rock);
  box(0, base + 0.206, width - 0.06, 0.055, 0.035, len - 0.035, iron);
  box(0, -0.224, width - 0.15, -base - 0.43, 0.18, len - 0.18, seal);
  // Separate the perimeter nosing from the service plates. The orange lip
  // follows the climb contact all the way around the box.
  for (const side of [-1, 1]) {
    const { plate, q, arrow } = end(side);
    plate(0, 0, width, 0.194, 0, 0.22, orange);
    plate(0, -0.194, width - 0.038, 0.066, 0.02, 0.18, steel);
    plate(0, base + 0.284, width - 0.04, 0.078, 0.02, 0.18, zinc);
    box(side * (edge - 0.11), 0, 0.22, 0.194, 0.22, len - 0.22, orange);
    box(side * (edge - 0.125), -0.194, 0.168, 0.03, 0.263, len - 0.263, steel);
    const opening = -base - 0.544,
      rows = Math.round(opening / 0.139),
      spacing = opening / rows;
    for (let j = 0; j < count; j++) {
      const u = pitch * (j - (count - 1) / 2);
      const half = (pitch - 0.128) / 2;
      arrow(u, -0.099, 0.249, -0.066, 0.065);
      // Folded weather blades. The underside, hem and upper face meet
      // at the same arrises even when viewed from the side of the bypass.
      for (let i = 0; i < rows; i++) {
        const v = base + 0.301 + i * spacing;
        const a = (s: number) => q(u + s * half, v, 0.039);
        const b = (s: number) => q(u + s * half, v + 0.023, 0.039);
        const c = (s: number) => q(u + s * half, v + spacing * 0.85, 0.162);
        trim.face(a(-1), a(1), b(1), b(-1), silver);
        trim.face(b(-1), b(1), c(1), c(-1), 0x859894, 1, 0.38);
        trim.face(a(1), a(-1), c(-1), c(1), steel, 0.92, 0.36);
      }
      plate(u, -0.26, 0.04, opening, 0.019, 0.18, steel);
      for (const sign of [-1, 1]) {
        plate(u + sign * (half + 0.032), -0.26, 0.064, opening, 0.018, 0.18, skin);
        const k = (a: number, b: number) => q(u + sign * a, 0, b);
        markings.face(k(0.13, 0.064), k(0.317, 0.064), k(0.317, 0.169), k(0.13, 0.169), pale);
      }
    }
    for (const sign of [-1, 1]) {
      plate(sign * (edge - 0.13), -0.26, 0.26, opening, 0, 0.18, skin);
      for (const v of [-0.349, base + 0.373]) hex(f, (a, b) => q(sign * (edge - 0.13) + a, v + b, 0), steel);
    }
    const rail = side * (edge - 0.0375);
    box(rail, -0.194, 0.075, -base - 0.4, 0.18, 0.263, zinc);
    box(rail, -0.194, 0.075, -base - 0.4, len - 0.263, len - 0.18, zinc);
    const panels = width > 5 ? 4 : 2;
    const step = (len - 0.526) / panels;
    for (let j = 0; j < panels; j++) {
      const t = 0.263 + step * j;
      box(side * (edge - 0.052), -0.226, 0.046, -base - 0.463, t + 0.009, t + step - 0.009, skin);
      const latch = j % 2 ? t + 0.13 : t + step - 0.13;
      box(side * (edge - 0.019), base / 2 + 0.102, 0.02, 0.204, latch - 0.044, latch + 0.044, iron);
      box(side * (edge - 0.0045), base / 2 + 0.072, 0.009, 0.144, latch - 0.016, latch + 0.016, zinc);
      const hinge = j % 2 ? t + step - 0.059 : t + 0.059;
      for (const v of [-0.375, base + 0.375]) {
        box(side * (edge - 0.022), v + 0.048, 0.014, 0.096, hinge - 0.039, hinge + 0.039, zinc);
        const axis = (b: number) => p(side * (edge - 0.014), v + b, hinge);
        trim.pipe(axis(-0.057), axis(0.057), 0.014, steel, 8);
      }
      // Vented service door on one half of each pair. The other carries
      // a recessed disconnect with a small orange rotary handle.
      const m = t + step / 2;
      if (j % 2) {
        for (let k = 0; k < 4; k++) {
          const v = base + 0.353 + k * 0.055;
          box(side * (edge - 0.026), v, 0.006, 0.024, m - 0.266, m + 0.266, iron);
          box(side * (edge - 0.019), v + 0.012, 0.02, 0.012, m - 0.272, m + 0.272, zinc);
        }
      } else {
        const v = -0.434;
        box(side * (edge - 0.023), v + 0.102, 0.012, 0.204, m - 0.102, m + 0.102, steel);
        const axis = (a: number) => p(side * (edge - a), v, m);
        trim.pipe(axis(0.017), axis(0.009), 0.069, 0xffb549, 20);
        box(side * (edge - 0.0045), v + 0.048, 0.009, 0.096, m - 0.019, m + 0.019, 0xbc3917);
      }
    }
  }
  const front = (len - deck) / 2;
  box(0, -0.034, width - 0.44, 0.19, 0.22, front, steel);
  box(0, -0.034, width - 0.44, 0.19, len - front, len - 0.22, steel);
  for (let i = 0; i <= count; i++) {
    const u = (i - count / 2) * pitch;
    box(u, -0.034, 0.105, 0.19, front, len - front, steel);
  }
  for (let i = 0; i < count; i++) {
    const u = pitch * (i - (count - 1) / 2);
    fan(f, u, len / 2, pitch - 0.025, deck);
    for (const side of [-1, 1]) {
      const a = side < 0 ? 0.235 : len - front + 0.014;
      box(u, 0, pitch - 0.025, 0.034, a, a + front - 0.25, 0xbbc6c2);
      if (front < 0.6) continue;
      for (const sign of [-1, 1]) {
        const center = u + sign * pitch * 0.334;
        const slot = (x: number, t: number) => p(center + x, 0, a + t);
        markings.face(slot(-0.144, 0.308), slot(0.144, 0.308), slot(0.144, 0.384), slot(-0.144, 0.384), steel);
        for (const x of [-0.184, 0.184]) hex(f, (s, t) => slot(x + s, 0.346 + t), iron, 0.014);
      }
    }
  }
}
