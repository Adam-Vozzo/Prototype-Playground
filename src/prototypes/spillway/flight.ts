import { type casting, orange, pale, steel } from './casting';
import { center, districts, height, track } from './course';
import { neighbourhood } from './neighbourhood';
import type { Solid } from './collision';
import type { createFlora } from './flora';

type Point = [number, number, number];
const zinc = 0xb0bcb7,
  graphite = 0x293c41;

// An L-shaped escape stair. The long diagonal across the court goes under
// its second flight. The landing meets the gallery roof and faces the higher
// arcade rim, so the same climb can lead to two different crossings.
export function stairs(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const roofs = neighbourhood();
  for (const zone of districts) {
    if (zone.kind !== 'arcade') continue;
    const d = zone.start,
      side = -zone.side;
    const court = roofs.find((r) => r.d === d && r.side === side && r.use === 'court')!;
    const gallery = roofs.find((r) => r.d === d + 11 && r.side === side && r.use === 'loggia')!;
    const { rock, trim } = forms.at(d);
    const origin = center(track(d + 1), d);
    const x = (u: number) => origin + side * u;
    const p = (u: number, t: number, h: number): Point => [x(u), h, -d - t];
    const ground = (t: number) => court.y + t * court.dy;
    const start = 1.56,
      corner = 6.18,
      width = 2.64,
      inner = 17.36,
      edge = inner + width;
    const turn = corner + width,
      finish = inner - (corner - start);
    const bottom = ground(start),
      top = gallery.y + 5.67,
      mid = (top + bottom) / 2;
    const count = 14,
      rise = (mid - bottom) / count,
      run = (corner - start) / count;
    function concrete(
      u: number,
      t: number,
      y: number,
      w: number,
      l: number,
      h: number,
      color = pale,
      contact = h,
    ) {
      rock.box(x(u), y, -d - t - l / 2, w, h, l, color);
      solids.push({ x: x(u), y, d: d + t, width: w, depth: l, height: contact });
    }
    function landing(a: number, b: number, t: number, s: number, y: number) {
      const u = (a + b) / 2;
      concrete(u, t, y, b - a, s - t, 0.35);
      concrete(u, t + 0.045, y - 0.35, b - a - 0.09, s - t - 0.09, 0.23, pale);
    }
    function column(u: number, t: number, h: number) {
      const y = ground(t);
      concrete(u, t - 0.36, h - 0.58, 0.7, 0.72, h - y - 0.38, pale);
      concrete(u, t - 0.55, h - 0.58, 1.04, 1.1, 0.25, pale);
      trim.box(x(u), y + 0.23, -d - t, 0.733, 0.36, 0.746, steel);
    }

    landing(inner, edge, corner, turn, mid);
    column(edge - 0.75, turn - 0.74, mid);
    landing(6.84, finish, corner, turn, top);
    landing(6.84, 13.62, turn, 11, top);
    column(7.55, corner + 0.71, top);
    trim.box(x(10.12), top - 0.065, -d - corner + 0.016, 3.67, 0.133, 0.043, orange);
    trim.box(x(10.12), top + 0.005, -d - corner - 0.062, 3.67, 0.016, 0.13, orange);
    column(7.56, 10.28, top);
    column(12.81, 10.28, top);
    // An inset work light in the joint between the two landing panels.
    // Both ends stop inside the steel channel, clear of the piers.
    trim.box(x(9.79), top - 0.35, -d - turn, 5.81, 0.225, 0.09, graphite);
    const lens = (u: number, t: number) => p(9.79 + side * u, turn + t, top - 0.576);
    for (const offset of [-1.28, 1.28])
      trim.face(
        lens(offset - 0.98, 0.03),
        lens(offset + 0.98, 0.03),
        lens(offset + 0.98, -0.03),
        lens(offset - 0.98, -0.03),
        0xffdfaf,
        4.2,
        4.2,
      );
    // Keep the corner garden off the two landings and away from the turn.
    concrete(7.55, corner + 0.02, top + 0.18, 1.4, 1.02, 0.18, pale);
    plants.meadow(x(7.55), top + 0.18, -d - corner - 0.53, 1.24, 0.91, 0.74);
    for (const a of [7.25, 7.74]) plants.vine(x(a), top + 0.18, -d - corner, 1.46 + (a - 7.5) * 1.53);

    // A short wrap of enamel at the handhold and a matching take-off
    // edge leave the lower gallery exit free for a running turn.
    const parapet = height(track(d + 1), d) + 6.8;
    trim.box(x(8.33), parapet - 0.013, -d - 11.993, 1.94, 0.104, 0.022, orange);
    trim.box(x(8.33), parapet + 0.006, -d - 12.054, 1.94, 0.019, 0.144, orange);
    trim.box(x(8.33), top + 0.004, -d - 10.94, 1.94, 0.05, 0.128, orange);
    for (const u of [7.52, 7.96, 8.4, 8.84, 9.12])
      trim.box(x(u), top + 0.004, -d - 10.82, 0.135, 0.011, 0.037, zinc);

    // Keep each nosing, grip insert and contact plane on the same tread.
    // Rise along d first, then back in across x after the quarter turn.
    for (const across of [false, true]) {
      const y0 = across ? mid : bottom;
      // Continuous inclined soffit, rebated behind the tread ends and
      // let into the supporting landings. Keep its side arrises crisp.
      const under = (u: number, s: number, h: number) => {
        const high = y0 + (s * rise) / run - h;
        return across
          ? p(inner - s, corner + width * 0.5 + side * u, high)
          : p(inner + width * 0.5 + side * u, start + s, high);
      };
      const a = -0.06,
        b = corner - start + 0.06,
        w = width / 2 - 0.04;
      rock.face(
        under(-w, b, 0.518),
        under(w, b, 0.518),
        under(w, a, 0.518),
        under(-w, a, 0.518),
        pale,
        0.7,
        0.7,
      );
      for (const sign of [-1, 1]) {
        const lo = sign > 0 ? a : b,
          hi = sign > 0 ? b : a,
          u = sign * w;
        rock.face(under(u, lo, 0.518), under(u, hi, 0.518), under(u, hi, 0.066), under(u, lo, 0.066), pale);
      }
      for (let i = 0; i < count; i++) {
        const y = y0 + rise * (i + 1);
        const u = across ? inner - (i + 0.5) * run : inner + width / 2;
        const t = across ? corner : start + i * run;
        const w = across ? run : width,
          l = across ? width : run;
        concrete(u, t, y, w, l, 0.39, pale, 0.518 + rise);
        const inlay = (offset: number, n: number, h: number, color: number) => {
          const axis = across ? inner - i * run - offset : u;
          const f = across ? corner + width / 2 : t + offset;
          trim.box(
            x(axis),
            y + 0.003,
            -d - f,
            across ? n : width - 0.074,
            h,
            across ? width - 0.074 : n,
            color,
          );
        };
        inlay(0.014, 0.04, 0.047, i === 0 || i === count - 1 ? orange : zinc);
        inlay(0.064, 0.021, 0.008, graphite);
        inlay(0.102, 0.021, 0.008, graphite);
      }
    }

    // One continuous bent steel handrail. The open side permits a vault
    // partway up. Its toe plates and return bends follow both flights.
    const r = 0.041,
      out = edge - 0.12,
      back = turn - 0.12;
    function post(u: number, t: number, y: number, h: number, saddle?: [Point, Point]) {
      trim.pipe(p(u, t, y - 0.001), p(u, t, y + 0.026), 0.102, steel);
      trim.pipe(p(u, t, y + 0.026), p(u, t, y + 0.115), 0.063, zinc);
      for (const angle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
        const bolt = (v: number) => p(u + 0.081 * Math.cos(angle), t + 0.081 * Math.sin(angle), y + v);
        trim.pipe(bolt(0.026), bolt(0.039), 0.011, zinc, 6);
      }
      trim.pipe(p(u, t, y + 0.115), p(u, t, h - 0.068), r, steel, 24);
      if (saddle) {
        // The socket sits below the clamp. Only its narrow spigot enters
        // the sloping sleeve, leaving the orange tube unbroken.
        trim.pipe(p(u, t, h - 0.076), p(u, t, h - 0.017), 0.024, zinc, 20);
        trim.pipe(...saddle, r + 0.009, steel, 24);
      } else trim.pipe(p(u, t, h - 0.084), p(u, t, h + 0.022), r + 0.009, steel, 24);
    }
    for (const across of [false, true]) {
      const y0 = across ? mid : bottom;
      const base = (s: number) => y0 + 1.06 + (rise * s) / run;
      const rail = (s: number, h = base(s)): Point => (across ? p(inner - s, back, h) : p(out, start + s, h));
      const span = corner - start;
      const a = across ? 0.18 : 0.31,
        b = across ? span - 0.31 : span - 0.18;
      trim.pipe(rail(a), rail(b), r, orange);
      if (across) trim.bend(rail(-0.18, mid + 1.06), rail(0), rail(a), r, orange);
      else trim.bend(rail(b), rail(span), rail(span + 0.18, mid + 1.06), r, orange);
      const end = across ? span - run / 2 : run / 2;
      const elbow = across ? b : a;
      trim.bend(rail(elbow), rail(end), rail(end, base(end) - 0.16), r, orange);
      for (let i = 0; i < count; i++) {
        const u = across ? inner - (i + 0.5) * run : out;
        const t = across ? back : start + (i + 0.5) * run;
        const y = y0 + rise * (i + 1),
          height = base((i + 0.5) * run);
        solids.push({
          x: x(u),
          y: height + 0.03,
          d: d + t - (across ? 0.054 : run / 2),
          width: across ? run : 0.108,
          depth: across ? 0.108 : run,
          height: height - y + 0.03,
        });
        const last = across ? i === count - 1 : i === 0;
        const station = (i + 0.5) * run;
        if (last) post(u, t, y, base(end) - 0.16);
        else if (i === 3 || i === 8 || i === (across ? 11 : 12))
          post(u, t, y, height, [rail(station - 0.074), rail(station + 0.074)]);
      }
    }
    const railTop = mid + 1.06;
    const joint = (u: number, t: number) => p(u, t, railTop);
    trim.pipe(joint(out, corner + 0.18), joint(out, back - 0.24), r, orange);
    trim.bend(joint(out, back - 0.24), joint(out, back), joint(out - 0.24, back), r, orange);
    trim.pipe(joint(out - 0.24, back), joint(inner + 0.18, back), r, orange);
    post(out, back - 0.38, mid, railTop, [joint(out, back - 0.46), joint(out, back - 0.3)]);
    post(inner + 0.34, back, mid, railTop, [joint(inner + 0.26, back), joint(inner + 0.42, back)]);
    solids.push(
      { x: x(out), y: railTop + 0.04, d: d + corner, width: 0.108, depth: back - corner, height: 1.1 },
      {
        x: x((out + inner) / 2),
        y: railTop + 0.04,
        d: d + back - 0.054,
        width: out - inner,
        depth: 0.108,
        height: 1.1,
      },
    );
  }
}
