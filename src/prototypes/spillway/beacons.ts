import { type casting, pale, steel } from './casting';
import { center, gates, height, track, type Slab } from './course';

type Forms = ReturnType<typeof casting>;
type Point = [number, number, number];

// Watertight deck lights sit between the drain and edge paint. The lens and housing
// share a turned profile, with no stacked caps or overlapping cylinders.
const segments = 64;
const section = [
  // radius, rise, finish towards centre, lens intensity
  [0.247, 0, 0x263335],
  [0.237, 0.004, 0x162628],
  [0.231, 0.004, 0xc1c7c0],
  [0.217, 0.014, 0x81918f],
  [0.164, 0.014, 0xcccec5],
  [0.159, 0.018, steel],
  [0.151, 0.018, 0x152125],
  [0.146, 0.012, 0xff710f, 1.02],
  [0.139, 0.019, 0xff8214, 1.97],
  [0.124, 0.023, 0xff9c39, 3.76],
  [0.112, 0.023, 0xff8214, 3.76],
  [0.095, 0.019, 0xff710f, 1.97],
  [0.09, 0.012, 0x14272b],
  [0.084, 0.012, 0xb4bab3],
  [0.078, 0.021, 0x5c706f],
  [0.071, 0.023, 0x303f43],
];

function fixture(forms: Forms, s: Slab, x: number, d: number) {
  const { trim, markings } = forms.at(d);
  const y = height(s, d);
  // Local axes are orthonormal, even when the deck turns and falls together.
  const slope = Math.hypot(1, s.dy);
  // Allow for the narrowing of the shoulder on sharply sheared roofs.
  const scale = Math.min(1, 0.3 / Math.hypot(1, s.dx / slope) / section[0][0]);
  const p = (u: number, v: number, h: number): Point => [
    x + scale * u,
    y + (scale * (s.dy * v + h)) / slope,
    -d + (scale * (s.dy * h - v)) / slope,
  ];
  const angle = (i: number) => (2 * Math.PI * i) / segments;
  const rims = section.map(([r, h]) =>
    Array.from({ length: segments }, (_, i) => p(r * Math.cos(angle(i)), r * Math.sin(angle(i)), h)),
  );
  for (let k = 0; k < section.length - 1; k++) {
    const [r, h, color, power = 1] = section[k];
    const [inner, top, , nextPower = 1] = section[k + 1];
    const a = rims[k],
      b = rims[k + 1];
    const bevel = Math.atan2(top - h, r - inner);
    const normal = (i: number): Point => {
      const v = Math.sin(bevel) * Math.sin(angle(i)),
        n = Math.cos(bevel);
      return [Math.sin(bevel) * Math.cos(angle(i)), (s.dy * v + n) / slope, (s.dy * n - v) / slope];
    };
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      if (k === 3 && (i % 8 === 0 || j % 8 === 0)) continue; // fastener pockets
      const optic = power > 1;
      const guard = optic && (i % 16 === 0 || j % 16 === 0);
      const radiance = optic && !guard ? (i % 2 === 0 ? 0.93 : 1.07) : 0;
      trim.face(
        a[i],
        a[j],
        b[j],
        b[i],
        guard ? steel : color,
        radiance * power || 1,
        radiance * nextPower || 1,
        [normal(i), normal(j), normal(j), normal(i)],
        [a[i], a[j], b[j], b[i]].flatMap(([u, , v]) => [(u - x) / 3.15, ((-d - v) * slope) / 3.15]),
      );
    }
  }
  // The fasteners use the same boundary vertices as the flat mounting flange.
  for (let i = 0; i < segments; i += 8) {
    const a = (i + segments - 1) % segments,
      b = i + 1;
    const rim = [rims[3][a], rims[3][i], rims[3][b], rims[4][b], rims[4][i], rims[4][a]];
    const u = 0.19 * Math.cos(angle(i)),
      v = 0.19 * Math.sin(angle(i));
    function hex(r: number, h: number) {
      return rim.map((_, j) => {
        const t = angle(i) + ((j - 1) * Math.PI) / 3;
        return p(u + r * Math.cos(t), v + r * Math.sin(t), h);
      });
    }
    const seat = hex(0.016, 0.014),
      head = hex(0.013, 0.01),
      key = hex(0.006, 0.01),
      recess = hex(0.006, 0.005);
    for (let j = 0; j < 6; j++) {
      const m = (j + 1) % 6;
      trim.face(rim[j], rim[m], seat[m], seat[j], section[3][2]);
      trim.face(seat[j], seat[m], head[m], head[j], steel);
      trim.face(head[j], head[m], key[m], key[j], 0xc1c8c2);
      trim.face(key[j], key[m], recess[m], recess[j], 0x243436);
    }
    trim.face(recess[0], recess[1], recess[2], recess[3], 0x131e20);
    trim.face(recess[3], recess[4], recess[5], recess[0], 0x131e20);
  }
  const cap = rims[rims.length - 1];
  for (let i = 0; i < segments; i += 2)
    trim.face(cap[i], cap[i + 1], cap[(i + 2) % segments], p(0, 0, 0.023), 0x303f43);
  // Stencilled foundry mark under the lens guard.
  for (let i = 0; i < 3; i++) {
    const v = 0.017 - i * 0.025;
    const tip = 0.085 - i * 0.018;
    const onCap = (x: number, z: number) => p(x - 0.038 + z * 0.28, z, 0.023);
    markings.face(onCap(0, v), onCap(tip, v), onCap(tip, v + 0.015), onCap(0, v + 0.015), pale);
  }
}

export function beacons(forms: Forms) {
  for (const d of gates.slice(1)) {
    const s = track(d),
      offset = s.width / 2 - 0.79,
      middle = d + 0.0375;
    for (const side of [-1, 1]) fixture(forms, s, center(s, middle) + side * offset, middle);
    const mark = (side: number, at: number): Point => [
      center(s, middle) + side * (offset - 0.28),
      height(s, at) + 0.002,
      -at,
    ];
    forms.at(d).markings.face(mark(-1, d), mark(1, d), mark(1, d + 0.075), mark(-1, d + 0.075), pale);
  }
}
