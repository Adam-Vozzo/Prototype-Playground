import { type casting, orange, pale, steel } from './casting';
import type { Solid } from './collision';
import { districts, layout, randomSource, seed, track } from './course';
import type { createFlora } from './flora';
import { neighbourhood } from './neighbourhood';

type Point = [number, number, number];
const zinc = 0xa2b0ab,
  graphite = 0x293b40;

// Above the garden wing of the atrium, the old filter beds carry a nursery.
// Its drying loft is level with the ribs over the sluice. Cut in across those
// ribs or keep going over the light wells to drop onto the exterior stair.
export function orchard(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  if (seed === 1 && layout === 'City') return;
  const roofs = neighbourhood();
  for (const zone of districts) {
    if (zone.kind !== 'atrium') continue;
    const side = -zone.side;
    const court = roofs.find((r) => r.d === zone.start && r.side === side && r.use === 'court')!;
    const d = court.d + court.depth;
    const garden = roofs.find((r) => r.d === d && r.side === side && r.use === 'garden')!;
    const roof = roofs.find((r) => r.d === d + garden.depth && r.side === side)!;
    const { x: origin, y: base } = track(d + 1);
    const roll = randomSource(seed ^ 0x68bc21 ^ Math.round(d * 31));
    const split = roll() < (layout === 'Flow' ? 0.23 : layout === 'Switchbacks' ? 0.86 : 0.54);
    const launch = 5.25 + roll() * 0.64;
    const catchAt = launch + 3.44 + roll() * 0.84;
    const last = 15.09 + roll() * 0.67;
    const high = 6.27 + roll() * 0.45;
    const second = split ? 6.23 : 5.85 + roll() * 0.59;
    const { rock, trim, wood, windows } = forms.at(d + 8);
    const x = (u: number) => origin + side * u;
    const p = (u: number, t: number, h: number): Point => [x(u), base + h, -d - t];

    // Each prism and its contact use the same near edge, including the raked
    // outer stair and both pitches of the roof. Dimensions are in metres.
    function piece(
      u: number,
      t: number,
      h: number,
      width: number,
      depth: number,
      height: number,
      mat = rock,
      color = pale,
      contact = true,
      dy = 0,
      dx = 0,
    ) {
      mat.box(x(u), base + h, -d - t - depth / 2, width, height, depth, color, dx * depth, dy * depth);
      if (contact)
        solids.push({
          x: x(u),
          d: d + t,
          y: base + h,
          width,
          depth,
          height,
          dx,
          dy,
        });
    }
    function metal(
      u: number,
      t: number,
      h: number,
      width: number,
      depth: number,
      height: number,
      color = steel,
    ) {
      piece(u, t, h, width, depth, height, trim, color, false);
    }

    // Follow the court edge through the bend. The rising cheek returns into
    // the existing roof below each tread even on the steepest entry grade.
    const run = 7.36;
    const start = garden.y - base - run * court.dy;
    const n = Math.max(14, Math.ceil((high - start) / 0.188));
    const tread = run / n;
    for (let i = 0; i < n; i++) {
      const t = (i - n) * tread,
        h = start + ((i + 1) * (high - start)) / n;
      const u = 19.38 + side * t * court.dx;
      const foot = garden.y - base + t * court.dy;
      piece(u, t, h, 3.2, tread, h - foot + 0.17, rock, pale, true, 0, court.dx);
      for (const v of [0.014, 0.099]) {
        piece(
          u + side * v * court.dx,
          t + v,
          h + 0.004,
          3.09,
          v < 0.02 ? 0.052 : 0.024,
          0.014,
          trim,
          i === 0 || i === n - 1 ? orange : zinc,
          false,
          0,
          court.dx,
        );
      }
    }

    // The outer rail is a single rake through five saddles with swept
    // returns at either end. Fit each socket to its own tread.
    const rake = (high - start) / run;
    const station = (i: number) => (i + 0.5 - n) * tread;
    const rail = (t: number, h = 0) => p(20.8 + side * t * court.dx, t, high + 1.08 + t * rake + h);
    const near = station(0),
      far = station(n - 1);
    trim.pipe(rail(near + 0.15), rail(far - 0.15), 0.041, steel);
    trim.bend(rail(near, -0.15), rail(near), rail(near + 0.15), 0.041, steel);
    trim.bend(rail(far - 0.15), rail(far), rail(far, -0.15), 0.041, steel);
    trim.pipe(rail(near, -0.53), rail(far, -0.53), 0.02, zinc);
    for (let j = 0; j <= 4; j++) {
      const t = station(Math.round((j * (n - 1)) / 4)),
        low = -1.08 + tread * rake * 0.5;
      trim.pipe(rail(t, low), rail(t, low + 0.024), 0.108, steel);
      trim.pipe(rail(t, low + 0.023), rail(t, low + 0.1), 0.061, zinc);
      trim.pipe(rail(t, low + 0.1), rail(t, j === 0 || j === 4 ? -0.15 : 0), 0.041, steel);
      if (j > 0 && j < 4) trim.pipe(rail(t - 0.046), rail(t + 0.046), 0.049, zinc);
    }
    solids.push({
      x: rail(near)[0],
      d: d + near,
      y: rail(near)[1] + 0.041,
      width: 0.093,
      depth: far - near,
      height: 1.13,
      dx: court.dx,
      dy: rake,
    });

    const inner = 12.44,
      outer = 19.23,
      mid = (inner + outer) / 2;
    function deck(a: number, b: number, y: number) {
      piece(mid, a, y, 8.11, b - a, 0.43);
      piece(mid, a + 0.052, y - 0.43, 8, b - a - 0.104, 0.088, trim, graphite);
      // A folded return protects the landing edge and marks the drop.
      metal(16.07, b - 0.15, y + 0.006, 3.38, 0.158, 0.024, orange);
      metal(16.07, b - 0.007, y - 0.018, 3.38, 0.018, 0.112, orange);
      for (const f of [a + 0.24, b - 0.27]) metal(mid, f, y + 0.003, 7.94, 0.025, 0.009, zinc);
    }
    deck(0, launch, high);
    // The stair turns inward at the tree. This short return is cast into
    // the side of its landing, leaving the pine's bed open to the sky.
    piece(20.49, 0, high, 1.2, 1.02, 0.43);
    deck(catchAt, split ? 11.9 : 20.3, second);
    if (split) deck(last, 20.3, 5.98);

    function bed(u: number, a: number, b: number, y: number, hand: number) {
      const len = b - a,
        z = -d - (a + b) / 2;
      piece(u, a, y + 0.44, 1.19, len, 0.44);
      metal(u, a - 0.015, y + 0.405, 1.22, len + 0.03, 0.046, zinc);
      plants.meadow(x(u), base + y + 0.44, z, 1.01, len - 0.17, 0.9);
      for (let t = a + 0.44; t < b - 0.26; t += 0.71) {
        plants.shrub(x(u + hand * 0.18), base + y + 0.44, -d - t, 0.42 + roll() * 0.33);
        if (roll() > 0.22)
          plants.vine(
            x(u + hand * 0.595),
            base + y + 0.44,
            -d - t,
            0.88 + roll() * 1.91,
            (side * hand * Math.PI) / 2,
          );
      }
    }
    bed(12.43, 1.18, launch - 1.1, high, -1);
    bed(19.24, 1.32, launch - 1.12, high, 1);
    bed(19.24, 11.18, split ? 11.86 : 14.2, second, 1);
    bed(19.24, 16.15, 18.7, split ? 5.98 : second, 1);

    // Each row of piers bears on an existing slab. The central aisle stays
    // clear for the lower jump. The steel posts above share the same axes.
    const eave = 10.42;
    function frame(t: number, h: number, post: boolean) {
      const ground = t < garden.depth ? garden : roof;
      const foot = ground.y - base + (t + d - ground.d) * ground.dy;
      const head = h - 0.518;
      piece(mid, t - 0.21, head, 7.66, 0.42, 0.36);
      for (const u of [inner, outer]) {
        piece(u, t - 0.2, head - 0.36, 0.51, 0.4, head - 0.36 - foot + 0.11);
        metal(u, t - 0.224, foot + 0.22, 0.55, 0.448, 0.32);
        metal(u, t - 0.219, head - 0.36, 0.573, 0.438, 0.105);
        if (!post) continue;
        piece(u, t - 0.092, eave, 0.167, 0.184, eave - h, trim, steel);
        metal(u, t - 0.147, h + 0.058, 0.286, 0.294, 0.058, zinc);
        metal(u, t - 0.112, h + 0.242, 0.206, 0.224, 0.184);
        metal(u, t - 0.126, eave, 0.239, 0.252, 0.178, zinc);
      }
      if (post) piece(mid, t - 0.107, eave + 0.21, 7.95, 0.214, 0.21, trim, steel);
    }
    frame(0.64, high, true);
    frame(launch - 0.61, high, true);
    frame(10.94, second, true);
    frame(15.92, split ? 5.98 : second, false);
    frame(19.29, split ? 5.98 : second, true);

    // Suspension rods cross the trough in pairs and seat under the rafter.
    // Leave the inward face of the second house open for the sideways leap.
    function trough(u: number, a: number, b: number, h: number, hand: number) {
      const length = b - a;
      piece(u, a, h, 0.82, length, 0.265, trim, steel);
      metal(u, a - 0.024, h + 0.005, 0.89, length + 0.048, 0.054, zinc);
      plants.meadow(x(u), base + h + 0.005, -d - (a + b) / 2, 0.77, length - 0.01, 0.68);
      for (let i = 0; i <= length - 0.6; i += 0.56) {
        const t = a + 0.31 + i;
        plants.shrub(x(u), base + h, -d - t, 0.34 + roll() * 0.22);
        plants.vine(x(u + 0.41 * hand), base + h, -d - t, 0.52 + roll() * 1.34, (side * hand * Math.PI) / 2);
        if (roll() < 0.58)
          plants.vine(x(u - 0.41 * hand), base + h, -d - t, 0.68 + roll(), (-side * hand * Math.PI) / 2);
      }
      for (const t of [a + 0.12, b - 0.12]) {
        metal(u, t - 0.049, h - 0.265, 0.97, 0.098, 0.077);
        for (const hand of [-1, 1]) {
          const at = (v: number, y: number) => p(u + hand * v, t, y);
          trim.pipe(at(0.46, h - 0.304), at(0.46, h + 0.23), 0.017, zinc, 12);
          trim.pipe(at(0.46, h + 0.23), at(0.02, eave + 0.57), 0.017, zinc, 12);
        }
      }
    }

    // A glazed roof pitch backs onto cedar sun screens. Each pane sits
    // between the purlins, leaving a clear view up from the garden floor.
    function canopy(a: number, b: number, floor: number) {
      const span = b - a,
        ridge = a + span * 0.47;
      const rise = Math.min(1.64, span * 0.24);
      const pitch = rise / (ridge - a),
        back = -rise / (b - ridge);
      const bottom = eave + 0.21;
      const width = outer - inner;
      const herbSide = a < 1 ? inner : outer;
      const herbY = floor + 2.91;
      trough(herbSide, a + 0.64, b - 0.67, herbY, a < 1 ? 1 : -1);
      piece(herbSide, a + 0.45, bottom + 0.43, 0.125, b - a - 0.9, 0.145, trim, steel);
      for (const u of [inner, outer]) {
        piece(u, a, bottom + 0.21, 0.16, ridge - a, 0.21, trim, steel, true, pitch);
        piece(u, ridge, bottom + 0.21 + rise, 0.16, b - ridge, 0.21, trim, steel, true, back);
      }
      piece(mid, ridge - 0.074, bottom + rise + 0.26, width + 0.49, 0.148, 0.26, trim, zinc);
      const bay = width / 6;
      for (let j = 0; j < 6; j++) {
        const u = inner + (j + 0.5) * bay;
        piece(u, a, bottom + 0.122, bay - 0.04, ridge - a, 0.049, windows, 0x789eaa, true, pitch);
        if (j) piece(u - bay / 2, a, bottom + 0.17, 0.052, ridge - a, 0.154, trim, zinc, true, pitch);
      }
      const strips = Math.ceil((b - ridge) / 0.28);
      for (let i = 0; i < strips; i++) {
        const s = ((i + 0.5) * (b - ridge)) / strips - 0.076;
        piece(
          mid,
          ridge + s,
          bottom + 0.143 + rise + s * back,
          width - 0.16,
          0.152,
          0.106,
          wood,
          i % 3 === 0 ? 0x896349 : 0x9e7556,
          true,
          back,
        );
      }
      for (const t of [a, b]) {
        // Folded zinc gutter with a recessed channel and capped ends.
        const edge = t === a ? t - 0.16 : t + 0.16;
        metal(mid, edge - 0.087, bottom + 0.058, width + 0.5, 0.174, 0.057, zinc);
        for (const v of [-0.077, 0.077])
          metal(mid, edge + v - 0.009, bottom + 0.145, width + 0.5, 0.018, 0.087, zinc);
        for (const sign of [-1, 1])
          metal(mid + sign * (width / 2 + 0.24), edge - 0.068, bottom + 0.145, 0.02, 0.136, 0.087, zinc);
      }
      // A single continuous rain leader discharges into the bed below.
      const collar = a - 0.16;
      const tube = (h: number, t = collar) => p(outer + 0.16, t, h);
      trim.pipe(tube(bottom + 0.03), tube(bottom - 0.23), 0.092, steel);
      trim.pipe(tube(bottom - 0.23), tube(floor + 1.03), 0.058, zinc);
      trim.bend(tube(floor + 1.03), tube(floor + 0.82), tube(floor + 0.82, a + 0.05), 0.058, zinc);
      const outlet = a < 1 ? a + 0.92 : a + 0.59;
      trim.pipe(tube(floor + 0.82, a + 0.05), tube(floor + 0.82, outlet - 0.12), 0.058, zinc);
      trim.bend(
        tube(floor + 0.82, outlet - 0.12),
        tube(floor + 0.82, outlet),
        tube(floor + 0.7, outlet),
        0.058,
        zinc,
      );
      trim.pipe(tube(floor + 0.7, outlet), tube(floor + 0.428, outlet), 0.058, zinc);
      for (const h of [bottom - 0.65, bottom - 2.5]) {
        trim.pipe(tube(h), tube(h + 0.085), 0.072, steel);
        metal(outer + 0.087, collar - 0.017, h + 0.069, 0.19, 0.193, 0.056);
      }
    }
    canopy(0.64, launch - 0.61, high);
    canopy(10.94, 19.29, second);
  }
}
