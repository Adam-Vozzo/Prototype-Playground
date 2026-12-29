import { slat } from './courts';
import { type Scene } from 'three';
import { fittings } from './fittings';
import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { districts } from './course';
import type { createFlora } from './flora';
import { neighbourhood, type Terrace } from './neighbourhood';

type Point = [number, number, number];
const iron = 0x263b3e,
  zinc = 0xa9bbb5,
  cedar = 0x967254;

export function rooftops(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
  scene: Scene,
) {
  const roofs = neighbourhood();
  // Only the entry courts. The arcade has stairs in this position and
  // the later wall needs the uninterrupted approach beside the shutter.
  function court(kind: 'wall' | 'atrium') {
    const zone = districts.find((z) => z.kind === kind);
    return roofs.find((t) => t.use === 'court' && t.d === zone?.start);
  }
  const stop = court('wall'),
    garden = court('atrium');
  if (stop) shelter(stop);
  if (garden) overlook(garden);

  function shelter(t: Terrace) {
    // Distance in from the coping, elevation above the level landing,
    // distance along the straight court. Enter from the shallow uphill end.
    const { side } = t,
      edge = t.x + (side * t.width) / 2;
    const d = t.d + 1.5,
      y = t.y + 1.5 * t.dy + 0.14;
    const { rock, trim, wood } = forms.at(d);
    const p = (u: number, h: number, f: number): Point => [edge - side * u, y + h, -d - f];
    function contact(u: number, h: number, f: number, w: number, rise: number, length: number) {
      solids.push({ x: edge - side * u, y: y + h, d: d + f, width: w, height: rise, depth: length });
    }
    function bar(
      u: number,
      h: number,
      f: number,
      w: number,
      rise: number,
      length: number,
      c: number,
      batch = trim,
    ) {
      batch.box(...p(u, h, f + length / 2), w, rise, length, c);
    }
    const base = 0.17 - 7.94 * t.dy;
    bar(1.56, -0.12, 0.055, 2.27, base - 0.12, 7.83, pale, rock);
    bar(1.56, -0.075, 0.04, 2.3, 0.045, 7.86, steel);
    bar(1.56, 0, 0, 2.38, 0.075, 7.94, pale, rock);
    contact(1.56, 0, 0, 2.38, base, 7.94);

    // Roll the windbreak into the sunshade. Reverse the extrusion on a
    // mirrored street to keep both exposed ends and the underside facing out.
    const near = side > 0 ? -0.16 : 6.06,
      far = 5.9 - near;
    const arc = (a: number, r: number, f: number) => p(1.5 - r * Math.cos(a), 1.64 + r * Math.sin(a), f);
    const normal = (a: number, sign: number): Point => [side * sign * Math.cos(a), sign * Math.sin(a), 0];
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 48,
        b = ((i + 1) * Math.PI) / 48;
      const A = arc(a, 1.14, near),
        B = arc(b, 1.14, near),
        C = arc(b, 1.14, far),
        D = arc(a, 1.14, far);
      const e = arc(a, 0.96, near),
        f = arc(b, 0.96, near),
        g = arc(b, 0.96, far),
        h = arc(a, 0.96, far);
      trim.face(A, D, C, B, zinc, 1, 1, [normal(a, 1), normal(a, 1), normal(b, 1), normal(b, 1)]);
      trim.face(e, f, g, h, 0x849998, 1, 1, [normal(a, -1), normal(b, -1), normal(b, -1), normal(a, -1)]);
      trim.face(e, A, B, f, pale);
      trim.face(h, g, C, D, pale);
    }
    // Chords follow the rolled edge on both the climbing and headroom sides.
    for (let i = 0; i < 12; i++) {
      const x = (1.14 * (i + 0.5)) / 12;
      const top = 1.64 + Math.sqrt(1.14 ** 2 - x * x);
      contact(1.5 - x, top, -0.16, 1.14 / 12, top - 1.64 - Math.sqrt(Math.max(0, 0.96 ** 2 - x * x)), 6.22);
    }
    bar(0.45, 1.08, 0, 0.18, 1.09, 5.9, steel);
    bar(0.45, 1.575, 0, 0.18, 0.495, 2.19, steel);
    bar(0.45, 1.64, -0.16, 0.18, 0.065, 6.22, iron);
    bar(0.45, 1.13, 2.19, 0.21, 0.05, 3.71, zinc);
    for (const f of [2.19, 3.99, 5.79]) bar(0.45, 1.575, f, 0.16, 0.445, 0.11, steel);
    contact(0.45, 1.64, 0, 0.18, 1.64, 5.9);
    for (const f of [-0.16, 5.88]) bar(2.38, 2.78, f, 1.76, 0.18, 0.18, pale);
    bar(2.36, 2.78, 2.01, 1.52, 0.18, 0.18, pale);
    bar(1.55, 2.78, 0.02, 0.1, 0.18, 5.86, steel);
    for (let i = 0; i < 6; i++) {
      const u = 1.72 + 0.254 * i;
      bar(u, 2.775, 0.02, 0.12, 0.042, 5.86, zinc);
      bar(u, 2.733, 0.02, 0.036, 0.068, 5.86, steel);
    }
    bar(3.19, 2.78, 0.02, 0.14, 0.18, 5.86, pale);
    bar(3.15, 2.6, 0.03, 0.09, 0.045, 5.84, iron);
    contact(2.38, 2.78, -0.16, 1.76, 0.18, 6.22);

    // A plant room vent sits behind a flanged access door. The blades
    // slope down across a deep recess and leave a slot at each end.
    bar(0.92, 1.64, 0.08, 0.76, 1.64, 1.93, iron);
    // The rear of the cabinet follows the rolled shell. A square box
    // here would break through the convex back above head height.
    const inlet = (h: number) => 1.5 - Math.sqrt(0.96 ** 2 - (h - 1.64) ** 2);
    const lip = side > 0 ? 0.08 : 2.01,
      end = 2.09 - lip;
    for (let i = 0; i < 10; i++) {
      const h = 1.64 + 0.067 * i,
        k = 1.64 + 0.067 * (i + 1);
      const a = inlet(h) - 0.004,
        b = inlet(k) - 0.004;
      trim.face(p(1.3, h, lip), p(a, h, lip), p(b, k, lip), p(1.3, k, lip), iron);
      trim.face(p(a, h, end), p(1.3, h, end), p(1.3, k, end), p(b, k, end), iron);
    }
    trim.face(p(1.3, 1.64, end), p(1.3, 1.64, lip), p(1.3, 2.31, lip), p(1.3, 2.31, end), iron);
    const back = inlet(2.31) - 0.004;
    trim.face(p(1.3, 2.31, lip), p(back, 2.31, lip), p(back, 2.31, end), p(1.3, 2.31, end), iron);
    // Folded corner returns and a removable toe guard.
    for (const f of [0.08, 1.977]) {
      bar(1.302, 2.31, f, 0.022, 2.275, 0.033, 0x445956);
      bar(1.307, 2.31, f + 0.01, 0.018, 2.275, 0.005, 0x677874);
    }
    for (const f of [0.107, 1.63]) {
      bar(1.302, 0.089, f, 0.024, 0.088, f < 1 ? 0.353 : 0.35, 0x536460);
    }
    const metal = fittings(scene, -side);
    const axis: Point = [-side, 0, 0];
    const enamel = 0x617370;
    // A 48 mm rebated leaf. The dark seal remains visible between the
    // two pressed jambs, and under the edge of the hinged panel.
    contact(0.94, 2.31, 0.08, 0.9, 2.31, 1.93);
    bar(1.317, 2.178, 0.495, 0.044, 2.16, 1.1, 0x112229);
    for (const f of [0.46, 1.573]) {
      bar(1.345, 2.148, f, 0.104, 2.148, 0.057, enamel);
      bar(1.367, 2.151, f + 0.005, 0.07, 2.151, 0.011, 0x85918c);
    }
    bar(1.345, 2.205, 0.46, 0.104, 0.057, 1.17, enamel);
    metal.round(p(1.37, 0.021, 1.045), 0.167, 0.038, 1.067, 0.009, 0x899593);
    for (let i = 0; i < 3; i++)
      metal.round(p(1.401 + 0.016 * i, 0.041, 1.045), 0.005, 0.0026, 1.04, 0.001, 0x697779);
    const face = 0x798c85;
    bar(1.361, 2.14, 0.524, 0.048, 2.094, 1.042, face);
    // Upper grille set into a folded flange. Each blade has an angled
    // weather return and a crimped lower edge. No hanging end caps.
    bar(1.387, 1.966, 0.713, 0.006, 0.717, 0.664, 0x0c191b);
    for (const f of [0.688, 1.376]) {
      bar(1.399, 1.973, f, 0.032, 0.732, 0.026, enamel);
      bar(1.414, 1.973, f, 0.007, 0.732, 0.006, 0x89968e);
    }
    for (const h of [1.254, 1.989]) bar(1.401, h, 0.688, 0.036, 0.016, 0.714, enamel);
    for (let j = 0; j < 20; j++) {
      const h = 1.96 - 0.035 * j;
      const a = side > 0 ? 1.377 : 0.713,
        b = 2.09 - a;
      const A = p(1.414, h - 0.026, a),
        B = p(1.414, h - 0.026, b),
        C = p(1.39, h, b),
        D = p(1.39, h, a);
      trim.face(A, B, C, D, 0x80908b, 0.88, 1);
      trim.face(B, A, D, C, 0x3e5051, 0.66, 0.53);
      bar(1.413, h - 0.026, 0.713, 0.004, 0.004, 0.664, 0x9aaba5);
    }
    for (const h of [0.227, 1.661, 1.915]) {
      metal.round(p(1.385, h + 0.048, 0.533), 0.004, 0.095, 0.024, 0.001, 0x798481);
      for (let i = 0; i < 3; i++) {
        metal.rod(p(1.393, h + 0.032 * i, 0.52), p(1.393, h + 0.032 * i + 0.0315, 0.52), 0.0085, 0xbfc4bf, 14);
      }
      for (const i of [1, 2])
        metal.rod(
          p(1.393, h + 0.032 * i - 0.001, 0.52),
          p(1.393, h + 0.032 * i + 0.001, 0.52),
          0.009,
          0x525c5a,
          14,
        );
    }
    // Shallow shield over the task light with a recessed, warm diffuser.
    bar(1.363, 2.292, 0.66, 0.14, 0.078, 0.77, steel);
    bar(1.397, 2.302, 0.625, 0.206, 0.013, 0.84, 0x687775);
    const lamp = (h: number, a: number) => p(1.434, h, 1.045 - side * a);
    trim.face(
      lamp(2.23, -0.348),
      lamp(2.23, 0.348),
      lamp(2.275, 0.348),
      lamp(2.275, -0.348),
      0xffe0bd,
      2.38,
      2.38,
    );
    // Separate circular roses for the cylinder and return lever.
    const spindle = 1.474;
    for (const h of [1.032, 0.947]) {
      metal.rod(p(1.384, h, spindle), p(1.387, h, spindle), 0.028, 0x293537);
      metal.turn(
        p(1.387, h, spindle),
        [
          [0.026, 0],
          [0.026, 0.006],
          [0.025, 0.008],
          [0.023, 0.009],
          [0, 0.009],
        ],
        axis,
      );
    }
    metal.rod(p(1.395, 0.947, spindle), p(1.4, 0.947, spindle), 0.012, 0xb3a182);
    metal.round(p(1.4, 0.947, spindle), 0.002, 0.014, 0.003, 0.0008, 0x232c2d);
    metal.rod(p(1.395, 1.032, spindle), p(1.404, 1.032, spindle), 0.014);
    const handle = [p(1.401, 1.032, spindle), p(1.43, 1.032, spindle)];
    for (let i = 1; i <= 8; i++) {
      const a = (Math.PI * i) / 16;
      handle.push(p(1.43 + 0.017 * Math.sin(a), 1.032, spindle - 0.017 + 0.017 * Math.cos(a)));
    }
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * i) / 16;
      handle.push(p(1.43 + 0.017 * Math.cos(a), 1.032, spindle - 0.116 - 0.017 * Math.sin(a)));
    }
    handle.push(p(1.405, 1.032, spindle - 0.133));
    metal.bend(handle, 0.01);
    metal.rod(p(1.404, 1.032, spindle - 0.133), p(1.406, 1.032, spindle - 0.133), 0.01);
    metal.round(p(1.387, 0.134, 1.045), 0.004, 0.156, 1.016, 0.001, 0x8b9391);
    for (const h of [0.069, 0.198])
      for (const f of [0.55, 1.54]) metal.rod(p(1.389, h, f), p(1.39, h, f), 0.004, 0x485653, 10);
    metal.build();
    // Timber seat on steel brackets. The end bed retains the soil at
    // the same level even as the roof falls away towards the stair.
    for (const f of [2.54, 4, 5.46]) {
      bar(0.89, 0.414, f, 0.7, 0.117, 0.085, zinc);
      bar(1.075, 0.297, f, 0.088, 0.297, 0.085, steel);
    }
    for (let i = 0; i < 5; i++) {
      const u = 0.697 + i * 0.13;
      slat(wood, p(u, 0.47, 4.04), 0.119, 0.056, 3.5, i % 3 === 1 ? 0x90694c : cedar);
      for (const f of [2.58, 4.04, 5.5]) trim.pipe(p(u, 0.468, f), p(u, 0.472, f), 0.008, iron, 12);
    }
    for (let i = 0; i < 3; i++)
      slat(wood, p(0.58, 0.71 + i * 0.126, 4.04), 0.081, 0.108, 3.5, i === 1 ? 0x916748 : cedar);
    contact(0.93, 0.47, 2.29, 0.72, 0.47, 3.5);
    bar(1.56, 0.32, 5.96, 2.34, 0.32, 1.94, pale, rock);
    contact(1.56, 0.32, 5.96, 2.34, 0.32, 1.94);
    plants.meadow(...p(1.56, 0.32, 6.93), 2.12, 1.74, 1);
    plants.shrub(...p(0.99, 0.32, 6.6), 0.92);
    plants.shrub(...p(1.88, 0.32, 6.86), 0.59);
  }

  function overlook(t: Terrace) {
    // A round tree well with a broad seat. Measure the setback normal
    // to the slanting coping, so even the tightest bend clears the rim.
    const r = 2.19,
      f = 5.6,
      d = t.d + f;
    const x = t.x + t.dx * f + t.side * (t.width / 2 - (r + 0.51) * Math.hypot(1, t.dx));
    const y = t.y + t.dy * f + 0.5 - r * t.dy;
    const { rock, trim, wood } = forms.at(d);
    const base = 0.54 - 2 * r * t.dy;
    function drum(lo: number, hi: number, radius: number, c: number, batch = trim) {
      batch.pipe([x, y + lo, -d], [x, y + hi, -d], radius, c, 96);
    }
    drum(-base, -0.23, r - 0.17, pale, rock);
    drum(-0.23, -0.12, r - 0.23, iron);
    drum(-0.12, -0.06, r, zinc);
    // Individual radial boards sit proud of the continuous steel support.
    const point = (a: number, radius: number, h: number): Point => [
      x + radius * Math.cos(a),
      y + h,
      -d + radius * Math.sin(a),
    ];
    for (let i = 0; i < 96; i++) {
      const a = (Math.PI * (i + 0.03)) / 48,
        b = (Math.PI * (i + 0.97)) / 48;
      const A = point(a, 1.68, 0),
        B = point(b, 1.68, 0),
        C = point(b, 2.17, 0),
        D = point(a, 2.17, 0);
      const e = point(a, 1.68, -0.06),
        f = point(b, 1.68, -0.06),
        g = point(b, 2.17, -0.06),
        h = point(a, 2.17, -0.06);
      const v = 0.315 * i;
      wood.face(
        A,
        B,
        C,
        D,
        [0x987350, 0x90694e, cedar, 0x956d50, cedar][(i * 89 + i * i * 36) % 5],
        1,
        1,
        undefined,
        [0, v, 0, v + 0.119, 0.49, v + 0.119, 0.49, v],
      );
      wood.face(g, h, D, C, cedar, 0.65);
      wood.face(h, e, A, D, cedar, 0.48, 1, undefined, [0.49, v - 0.06, 0, v - 0.06, 0, v, 0.49, v]);
      wood.face(f, g, C, B, cedar, 0.48, 1, undefined, [
        0,
        v + 0.179,
        0.49,
        v + 0.179,
        0.49,
        v + 0.119,
        0,
        v + 0.119,
      ]);
    }
    drum(-0.06, 0.039, 1.68, steel);
    drum(0.039, 0.05, 1.57, 0x524733);
    for (let i = -18; i < 18; i++) {
      const v = (r * i) / 18;
      solids.push({
        x,
        y,
        d: d + v,
        depth: r / 18,
        height: base,
        width: 2 * Math.sqrt(r * r - (v + r / 36) ** 2),
      });
    }
    plants.meadow(x, y + 0.05, -d, 2.18, 2.18, 1.1);
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9;
      plants.shrub(
        x + 1.18 * Math.cos(a),
        y + 0.05,
        -d + 1.18 * Math.sin(a),
        0.49 + 0.18 * Math.cos(3 * a + 1),
      );
    }
    plants.pine(x - 0.23, y + 0.05, -d, 6.65);
    solids.push({ x: x - 0.04, y: y + 3.9, d: d - 0.21, width: 0.48, height: 3.9, depth: 0.42 });
  }
}
