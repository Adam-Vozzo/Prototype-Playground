import type { casting } from './casting';
import {
  center,
  finish,
  gates,
  hasIntake,
  height,
  hurdles,
  lips,
  shutters,
  slabs,
  walls,
  type Slab,
} from './course.ts';

type Point = [number, number, number];
type Forms = ReturnType<typeof casting>;
export const outletDrainInset = 2.36;

// A roof-local frame. The rails, joints and drains follow the same two gradients
// as the contact surface, even on the doglegs. Only the flush seams use the
// offset batch. Metal castings rise from the concrete by at most 12 mm.
export function deck(forms: Forms, s: Slab) {
  const { markings, trim } = forms.at(s.start);
  const p = (u: number, d: number, h = 0): Point => [center(s, d) + u, height(s, d) + h, -d];

  // The steel frame surrounds a run of cast slots. Each well shares its four
  // edges with the adjacent lands, with a return down to the dark throat.
  function grate(u: number, d: number, length: number, width: number, across = false) {
    const q = (x: number, v: number, h: number) => (across ? p(u + v, d - x, h) : p(u + x, d + v, h));
    const half = width / 2;
    const rim = (inset: number, h: number) => [
      q(-half + inset, inset, h),
      q(half - inset, inset, h),
      q(half - inset, length - inset, h),
      q(-half + inset, length - inset, h),
    ];
    function band(a: readonly Point[], b: readonly Point[], color: number) {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        trim.face(a[i], a[j], b[j], b[i], color);
      }
    }
    const seat = rim(0.016, 0.002);
    const bevel = rim(0.026, 0.012);
    const frame = rim(0.056, 0.012);
    band(rim(0, 0), seat, 0x455253);
    band(seat, bevel, 0xb2b8b2);
    band(bevel, frame, 0x768482);
    const r = half - 0.056;
    // Broad end lugs with countersunk fasteners. Tile the cap itself so there
    // are no separate discs sitting on top of the frame.
    for (const v of [0.1, length - 0.1]) {
      const ring = (radius: number, h: number) =>
        Array.from({ length: 12 }, (_, i) => {
          const t = ((i - 1.5) * Math.PI) / 6;
          const x = Math.cos(t),
            y = Math.sin(t);
          if (radius) return q(radius * x, v + radius * y, h);
          const scale = Math.max(Math.abs(x), Math.abs(y));
          return q((r * x) / scale, v + (0.044 * y) / scale, h);
        });
      const edge = ring(0, 0.012),
        socket = ring(0.029, 0.012),
        pin = ring(0.02, 0.005);
      for (let i = 0; i < 12; i++) {
        const j = (i + 1) % 12;
        trim.face(edge[i], edge[j], socket[j], socket[i], 0x87938d);
        trim.face(socket[i], socket[j], pin[j], pin[i], 0x38494b);
        if (!(i % 2)) trim.face(pin[i], pin[j], pin[(i + 2) % 12], q(0, v, 0.005), 0xa8aea3);
      }
    }
    const n = Math.round((length - 0.288) / 0.095);
    const pitch = (length - 0.288) / n;
    for (let i = 0; i < n; i++) {
      const a = 0.144 + i * pitch,
        b = a + pitch;
      const land = a + pitch * 0.48;
      trim.face(q(-r, a, 0.012), q(r, a, 0.012), q(r, land, 0.012), q(-r, land, 0.012), 0x99a29c);
      const slot = [
        q(-r + 0.015, land + 0.009, 0.003),
        q(r - 0.015, land + 0.009, 0.003),
        q(r - 0.015, b - 0.009, 0.003),
        q(-r + 0.015, b - 0.009, 0.003),
      ] as const;
      band([q(-r, land, 0.012), q(r, land, 0.012), q(r, b, 0.012), q(-r, b, 0.012)], slot, 0x627171);
      trim.face(...slot, 0x29393c, 0.5, 0.94);
    }
  }

  // Circular inspection ports at the timing posts. Cancel lateral shear for
  // this casting only and measure its radius in the plane of the slope.
  function cover(u: number, d: number) {
    const n = 64,
      stretch = Math.hypot(1, s.dy);
    const point = (i: number, r: number, h: number) => {
      const t = (i * Math.PI * 2) / n;
      const v = (r * Math.sin(t)) / stretch;
      return p(u + r * Math.cos(t) - s.dx * v, d + v, h);
    };
    const profile = [
      // radius, rise, finish of the annulus inside this edge
      [0.46, 0, 0x465252],
      [0.44, 0.003, 0xb2b8ad],
      [0.43, 0.011, 0x73817d],
      [0.385, 0.011, 0x364646],
      [0.37, 0.004, 0x9ba59f],
      [0.357, 0.01, 0x82908c],
      [0.31, 0.01, 0x576868],
      [0.296, 0.006, 0x9ca59e],
      [0.285, 0.01, 0x74817c],
      [0.16, 0.01, 0x4b5e5f],
      [0.145, 0.005, 0x97a19a],
      [0.132, 0.01, 0x83918f],
    ];
    for (let i = 0; i < n; i++) {
      const arc = (r: number, h: number) => [point(i, r, h), point(i + 1, r, h)];
      let [a, b] = arc(0.46, 0);
      for (let k = 1; k < profile.length; k++) {
        const [r, h] = profile[k];
        const [c, e] = arc(r, h);
        const key = k === 6 && i % 16 < 2;
        const rib = k === 9 && i % 4 === 0;
        trim.face(a, b, e, c, key ? 0x293b3d : rib ? 0x637370 : profile[k - 1][2]);
        a = c;
        b = e;
      }
      if (i % 2 === 0) trim.face(a, b, point(i + 2, 0.132, 0.01), p(u, d, 0.01), 0x83918f);
    }
  }

  // Recessed seal and one glint on the downhill arris of a construction joint.
  function joint(d: number, extent: number) {
    const strip = (a: number, b: number, color: number) =>
      markings.face(p(-extent, a), p(extent, a), p(extent, b), p(-extent, b), color);
    strip(d, d + 0.026, 0x737e79);
    strip(d + 0.026, d + 0.044, 0xe4e4db);
  }

  // A narrow slot feeds each catch basin. Break the run at the painted
  // checkpoint, the intake plinth and the transverse drain in the shutter.
  function channel(u: number, from: number, to: number) {
    const segment = (a: number, b: number) => {
      if (b - a < 0.5) return;
      const line = (x: number, y: number, color: number) =>
        markings.face(p(u + x, a), p(u + y, a), p(u + y, b), p(u + x, b), color);
      line(-0.065, -0.021, 0xa8ada6);
      line(-0.021, 0.021, 0x505e5d);
      line(0.021, 0.065, 0xb9bcb2);
    };
    const breaks = [
      ...gates.slice(1).map((d) => [d - 0.015, d + 0.09]),
      ...hurdles.map((h) => [h.start - 0.12, h.end + 0.12]),
      ...shutters.map((d) => [d + 0.12, d + 0.44]),
    ]
      .filter(([a, b]) => a < to && b > from)
      .sort(([a], [b]) => a - b);
    for (const [a, b] of breaks) {
      segment(from, a);
      from = b;
    }
    segment(from, to);
  }

  return { grate, cover, joint, channel };
}

export function apron(forms: Forms): void {
  for (const [i, s] of slabs.entries()) {
    if (s.service) continue;
    const { grate, cover, joint, channel } = deck(forms, s);
    const edge = s.width / 2;
    if (!i) {
      // The planter drains turn in towards the crest, leaving clear pavement
      // between them for the first pair of arrows.
      grate(-3.16, 2.51, 1.96, 0.38, true);
      grate(1.2, 2.51, 1.96, 0.38, true);
      for (const side of [-1, 1]) channel(side * 3, -1.7, 2.32);
      continue;
    }
    const approach = hasIntake && i === 1;
    if (approach) {
      for (const side of [-1, 1]) {
        channel(side * 3, 3.06, 6.7);
        grate(side * 3, 6.7, 2.15, 0.32);
      }
    }
    if (slabs[i - 1].end === s.start) {
      joint(s.start + 0.016, approach ? 3.25 : Math.min(edge, slabs[i - 1].width / 2) - 0.74);
    }
    for (const [index, gate] of gates.entries()) {
      if (gate > s.start && gate < s.end) cover((index % 2 ? -1 : 1) * (edge - 1.9), gate - 1.35);
    }
    // Runoff from the planted lintels falls directly into transverse strainers.
    for (const shutter of shutters) {
      if (shutter < s.start || shutter >= s.end) continue;
      const span = s.width - 1.6,
        count = Math.round(span / 1.55);
      for (let j = 0; j < count; j++) {
        grate(-span / 2 + (j * span) / count, shutter + 0.28, span / count, 0.32, true);
      }
    }
    if (s.step) continue;
    // Pull the catch basins back before a wall takeoff. Both sets of arrows
    // extend into the shoulders there.
    const wall = walls.some((w) => w.lip === s.end);
    const end = Math.min(finish - 1.12, s.end - (wall ? 4.25 : lips.includes(s) ? 1.13 : 0.65));
    for (const side of [-1, 1]) {
      // Reserve the two outer lanes for the pier feet and trellis shoes.
      const u = side * (edge - (s === slabs.at(-1) ? outletDrainInset : 1.17));
      channel(u, approach ? 9.1 : s.start + 0.35, end - 2.08);
      if (!hasIntake || s !== lips[0]) grate(u, end - 2.08, 2.08, 0.38);
    }
  }
}
