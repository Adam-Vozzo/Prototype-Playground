import { ExtrudeGeometry, Path, Shape, type Scene } from 'three';
import { fittings } from './fittings';
import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { districts, hasIntake } from './course';
import type { createFlora } from './flora';
import { neighbourhood } from './neighbourhood';

type Point = [number, number, number];
const iron = 0x27393a,
  nickel = 0xb7c7c1,
  lake = 0x557270;

// Cedar slats run along Z on both the seats and the backs. Carry the
// grain continuously around each bullnose and across the long faces.
export function slat(
  wood: ReturnType<ReturnType<typeof casting>['at']>['wood'],
  [x, top, z]: Point,
  width: number,
  rise: number,
  length: number,
  color: number,
) {
  const radius = 0.008;
  const profile = Array.from({ length: 20 }, (_, i) => {
    const corner = Math.floor(i / 5),
      a = ((corner + (i % 5) / 4) * Math.PI) / 2;
    const normal: Point = [Math.cos(a), Math.sin(a), 0];
    return {
      x: (corner === 0 || corner === 3 ? 1 : -1) * (width / 2 - radius) + radius * normal[0],
      y: -(corner < 2 ? radius : rise - radius) + radius * normal[1],
      normal,
    };
  });
  const section = (side: number, i: number): Point => [
    x + profile[i].x,
    top + profile[i].y,
    z + (side * length) / 2,
  ];
  let v = x + top;
  for (let i = 0; i < 20; i++) {
    const j = (i + 1) % 20;
    const { normal: a } = profile[i],
      { normal: b } = profile[j];
    const next = v + Math.hypot(profile[i].x - profile[j].x, profile[i].y - profile[j].y);
    wood.face(
      section(1, i),
      section(-1, i),
      section(-1, j),
      section(1, j),
      color,
      1,
      1,
      [a, a, b, b],
      [0, v, length, v, length, next, 0, next],
    );
    v = next;
  }
  for (const side of [-1, 1]) {
    const cap = (i: number) => section(side, side > 0 ? i : 19 - i);
    for (let i = 0; i < 9; i++) wood.face(cap(i), cap(i + 1), cap(18 - i), cap(19 - i), color, 0.8, 0.8);
  }
}

export function courts(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
  scene: Scene,
) {
  // u runs to the right along the seat, v out into the court. Only the
  // feet follow the grade. The boards and the waterline stay level.
  function bay(x: number, y: number, d: number, side: number, grade: number) {
    const { rock, trim, wood } = forms.at(d);
    const p = (u: number, h: number, v: number): Point => [x - side * v, y + h, -d + side * u];
    const floor = (u: number) => -side * u * grade;
    function contact(u: number, h: number, v: number, w: number, rise: number, depth: number) {
      solids.push({
        x: x - side * v,
        y: y + h,
        d: d - side * u - w / 2,
        width: depth,
        height: rise,
        depth: w,
      });
    }

    // Turn the glazed pots and bottle from their sections. Carry
    // the profile back inside the lip so the rim reads from above.
    function turn(u: number, v: number, profile: [number, number, number][], n = 28) {
      for (let j = 1; j < profile.length; j++) {
        const [r, a] = profile[j - 1],
          [s, b, color] = profile[j];
        const len = Math.hypot(s - r, b - a);
        const point = (i: number, h: number, radius: number) =>
          p(u + radius * Math.cos(i), h, v + radius * Math.sin(i));
        const normal = (i: number): Point => [
          (-side * Math.sin(i) * (b - a)) / len,
          (r - s) / len,
          (side * Math.cos(i) * (b - a)) / len,
        ];
        for (let k = 0; k < n; k++) {
          const l = (k * Math.PI * 2) / n,
            m = ((k + 1) * Math.PI * 2) / n;
          trim.face(point(m, a, r), point(l, a, r), point(l, b, s), point(m, b, s), color, 0.88, 1, [
            normal(m),
            normal(l),
            normal(l),
            normal(m),
          ]);
        }
      }
    }

    function pot(u: number, v: number, radius: number, glaze: number) {
      const h = floor(u) + radius * 1.75;
      const base = floor(u) - Math.abs(grade) * radius;
      turn(u, v, [
        [radius * 0.67, base - 0.004, iron],
        [radius * 0.67, base + 0.043, 0x654634],
        [radius * 0.75, base + 0.061, 0x7c5037],
        [radius * 0.92, h - 0.089, glaze],
        [radius * 0.93, h - 0.067, 0x805139],
        [radius, h - 0.057, glaze],
        [radius, h - 0.009, glaze],
        [radius * 0.97, h, glaze],
        [radius * 0.86, h, glaze],
        [radius * 0.86, h - 0.034, 0x643d29],
      ]);
      trim.pipe(p(u, h - 0.05, v), p(u, h - 0.033, v), radius * 0.87, 0x3d3225);
      plants.shrub(...p(u, h, v), radius * 1.69);
      contact(u, h, v, 1.82 * radius, h - base, 1.82 * radius);
    }

    function seat(occupied: boolean) {
      // Two cast shoes and a folded steel stretcher under the seat.
      const legs = [-0.605, 0.605];
      for (const u of legs) {
        const foot = floor(u);
        trim.box(...p(u, foot + 0.029, 0.34), 0.42, 0.042, 0.15, iron);
        trim.box(...p(u, 0.36, 0.34), 0.145, 0.332 - foot, 0.076, steel);
        trim.box(...p(u, 0.41, 0.33), 0.53, 0.05, 0.079, steel);
        trim.pipe(p(u, 0.369, 0.13), p(u, 0.862, 0.037), 0.028, steel, 12);
        for (const v of [0.183, 0.497])
          trim.pipe(p(u, foot + 0.028, v), p(u, foot + 0.041, v), 0.018, nickel, 6);
      }
      trim.box(...p(0, 0.39, 0.34), 0.087, 0.093, 1.21, iron);
      const cedar = [0x946849, 0xa67855, 0x8a6245, 0x99704e, 0x946947];
      for (let i = 0; i < cedar.length; i++) {
        const v = 0.138 + 0.105 * i;
        slat(wood, p(0, 0.466, v), 0.094, 0.056, 2.08, cedar[i]);
        for (const u of legs) trim.pipe(p(u, 0.465, v), p(u, 0.468, v), 0.008, nickel, 10);
      }
      for (let i = 0; i < 3; i++) {
        const v = 0.125 - 0.022 * i,
          h = 0.662 + i * 0.116;
        slat(wood, p(0, h, v), 0.054, 0.102, 2.08, cedar[4 - i]);
        for (const u of legs) trim.pipe(p(u, h - 0.051, v), p(u, h - 0.051, v + 0.031), 0.009, iron, 10);
      }
      contact(0, 0.466, 0.346, 2.08, 0.49, 0.52);
      contact(0, 0.894, 0.089, 2.08, 0.43, 0.128);
      if (!occupied) {
        // A planted parapet behind the gallery seat guards the drop.
        rock.box(...p(0, 0.648, -0.264), 0.486, 0.703, 2.1, pale);
        trim.box(...p(0, 0.695, -0.264), 0.509, 0.047, 2.129, steel);
        plants.meadow(...p(0, 0.695, -0.264), 0.457, 2.07, 0.9);
        plants.shrub(...p(-side * 0.713, 0.695, -0.295), 0.59);
        plants.vine(...p(side * 1.062, 0.695, -0.264), 0.58);
        contact(0, 0.695, -0.264, 2.129, 0.75, 0.509);
        return;
      }

      // A woven towel left to dry, curling over the front board. Uneven
      // folds deepen past the seat edge and break up the two selvedges.
      const folds = [
        [0.18, 0.477],
        [0.47, 0.478],
        [0.585, 0.477],
        [0.608, 0.47],
        [0.62, 0.452],
        [0.623, 0.412],
        [0.624, 0.296],
        [0.623, 0.278],
        [0.624, 0.263],
        [0.622, 0.224],
        [0.624, 0.199],
      ];
      function cloth(i: number, j: number) {
        const [v, h] = folds[j],
          wave = Math.sin(i * 1.16 + j * 0.12) + 0.46 * Math.cos(i * 1.77),
          drop = Math.max(0, 0.46 - h);
        return p(
          -0.795 + i * 0.029 + 0.06 * (v - 0.3),
          h + 0.005 * wave + (0.047 * Math.sin(i * 0.6) + 0.08 * Math.sin(i * 0.12)) * drop,
          v + (0.1 * drop + 0.002) * wave,
        );
      }
      for (let j = 1; j < folds.length; j++) {
        for (let i = 0; i < 16; i++) {
          const color = j === 7 || j === 9 ? 0x75817a : j === 8 ? 0xb2aba0 : i % 8 < 4 ? 0xbeb4a1 : 0xb9af9b;
          const a = cloth(i, j),
            b = cloth(i + 1, j),
            c = cloth(i + 1, j - 1),
            e = cloth(i, j - 1);
          trim.face(a, b, c, e, color);
          trim.face(b, a, e, c, color, 0.54, 0.54);
        }
      }
      // The short fringe at the selvage follows each small ripple.
      for (let i = 0; i < 48; i++) {
        const a = cloth(i / 3, folds.length - 1);
        const b = cloth((i + 0.6) / 3, folds.length - 1);
        const drop = (pt: Point): Point => [
          pt[0] + 0.002 * Math.cos(i),
          pt[1] - 0.018 - 0.009 * Math.sin(i * 6.7),
          pt[2] + 0.004 * Math.sin(i),
        ];
        trim.face(drop(a), drop(b), b, a, 0xb1a894);
        trim.face(a, b, drop(b), drop(a), 0x978f7c);
      }
      const u = -0.922,
        v = 0.436;
      turn(
        u,
        v,
        [
          [0.039, 0.466, iron],
          [0.047, 0.473, steel],
          [0.047, 0.489, nickel],
          [0.047, 0.661, 0x637471],
          [0.044, 0.675, 0x637471],
          [0.029, 0.694, 0x637471],
          [0.029, 0.707, nickel],
          [0.036, 0.71, steel],
          [0.036, 0.734, iron],
        ],
        20,
      );
      trim.pipe(p(u, 0.733, v), p(u, 0.737, v), 0.036, steel, 20);
      trim.bend(p(u - 0.022, 0.735, v), p(u, 0.814, v), p(u + 0.022, 0.735, v), 0.006, iron);
    }

    function fountain() {
      // A tiled service wall in the opening between piers. A planted
      // coping takes the irrigation line round the exposed return.
      const h = 2.17;
      rock.box(...p(0, h, 0), 0.45, 2.41, 1.53, pale);
      trim.box(...p(0, h + 0.025, 0), 0.484, 0.044, 1.57, steel);
      rock.box(...p(0, h + 0.205, 0), 0.53, 0.18, 1.61, pale);
      contact(0, h + 0.205, 0, 1.56, 2.615, 0.5);
      plants.meadow(...p(0, h + 0.205, 0), 0.479, 1.54, 0.8);
      plants.vine(...p(-0.805, h + 0.205, 0), 1.22);
      plants.vine(...p(-0.805, h + 0.205, 0.14), 0.72);
      trim.pipe(p(0.58, -0.21, -0.256), p(0.58, h, -0.256), 0.027, steel, 12);
      trim.bend(p(0.58, h, -0.256), p(0.58, h + 0.114, -0.256), p(0.58, h + 0.114, -0.16), 0.027, steel);

      for (const level of [0.17, 1.01, 1.98]) {
        trim.box(...p(0.58, level, -0.24), 0.053, 0.048, 0.125, steel);
        trim.pipe(p(0.58, level - 0.04, -0.256), p(0.58, level, -0.256), 0.034, nickel, 12);
      }
      // The small valve access panel faces the open channel.
      trim.box(...p(0, 1.34, -0.232), 0.023, 0.802, 0.65, steel);
      trim.box(...p(0, 1.319, -0.246), 0.014, 0.76, 0.608, 0x839591);
      for (const h of [0.66, 1.105])
        trim.pipe(p(0.308, h, -0.25), p(0.308, h + 0.104, -0.25), 0.016, nickel, 12);
      trim.pipe(p(-0.231, 0.935, -0.251), p(-0.231, 0.935, -0.264), 0.026, steel, 16);
      trim.pipe(p(-0.231, 0.935, -0.262), p(-0.231, 0.935, -0.27), 0.015, nickel, 6);

      // A recessed green tile panel with rounded glazed returns. Vary the
      // glaze by kiln batch and dry the tiles back to lime at the drain.
      const grout = 0x86897d;
      trim.box(...p(0, 2.07, 0.234), 0.025, 1.5, 1.29, grout);
      const tones = [0x667f75, 0x71877a, 0x758f83, 0x687e75, 0x58766d, 0x6b8276, 0x5d7971];
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 7; j++) {
          const u = 0.07 * (i - 8.5),
            v = 0.21 * (j - 3) + 1.32;
          const depth = 0.255 + 0.0013 * Math.sin(87 * i + 91 * j);
          const shade =
            tones[Math.floor((0.5 + 0.499 * Math.sin(73 * i + 46 * j + 11 * i * j)) * tones.length)];
          const edge = (a: number, b: number, c: number) => [
            p(u - a, v - b, c),
            p(u + a, v - b, c),
            p(u + a, v + b, c),
            p(u - a, v + b, c),
          ];
          const outer = edge(0.0338, 0.1038, 0.246),
            inner = edge(0.0325, 0.1025, depth);
          for (let k = 0; k < 4; k++) {
            const n = (k + 1) % 4;
            trim.face(outer[k], outer[n], inner[n], inner[k], shade, 0.67, 1);
          }
          trim.face(inner[0], inner[1], inner[2], inner[3], shade, j < 2 ? 0.78 : 0.9, 1);
        }
      // Retaining angles cap the exposed edges and terminate at a drip.
      for (const u of [-0.646, 0.646]) trim.box(...p(u, 2.079, 0.244), 0.039, 1.518, 0.019, steel);
      trim.box(...p(0, 2.09, 0.251), 0.052, 0.028, 1.316, nickel);
      trim.box(...p(0, 0.583, 0.253), 0.064, 0.024, 1.316, steel);
      // A pressed stainless worktop with a real cut-out. The spun bowl
      // turns back over its rolled lip, leaving the centre open for waste.
      const metal = fittings(scene);
      const v = 0.519;
      const tray = new Shape();
      tray.moveTo(-0.27, -0.274);
      tray.lineTo(0.187, -0.274);
      tray.absarc(0.187, -0.202, 0.072, -Math.PI / 2, 0, false);
      tray.lineTo(0.259, 0.202);
      tray.absarc(0.187, 0.202, 0.072, 0, Math.PI / 2, false);
      tray.lineTo(-0.27, 0.274);
      tray.closePath();
      const hole = new Path();
      hole.absarc(0, 0, 0.199, 0, 2 * Math.PI, true);
      tray.holes.push(hole);
      const deck = new ExtrudeGeometry(tray, {
        depth: 0.034,
        bevelSegments: 3,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        curveSegments: 32,
      });
      metal.add(deck.rotateX(-Math.PI / 2), p(0, 0.809, v), 0xadb4b2);
      // Two webs behind the apron carry the load back to the service wall.
      for (const u of [-0.201, 0.201]) {
        metal.round(p(u, 0.719, 0.268), 0.03, 0.181, 0.036, 0.003, 0x8d9998);
        metal.rod(p(u, 0.645, 0.276), p(u, 0.808, 0.56), 0.012, 0xadb1ac);
      }
      const bowl: [number, number][] = [];
      for (let i = 0; i <= 17; i++) {
        const t = 0.16 + ((Math.PI / 2 - 0.16) * i) / 17;
        bowl.push([0.19 * Math.sin(t), 0.844 - 0.159 * Math.cos(t)]);
      }
      metal.turn(
        p(0, 0, v),
        [
          [0, 0.684],
          [0.028, 0.684],
          ...bowl,
          [0.192, 0.846],
          [0.207, 0.846],
          [0.208, 0.848],
          [0.207, 0.85],
          [0.204, 0.851],
          [0.191, 0.851],
          [0.188, 0.849],
          [0.187, 0.845],
          ...bowl.reverse().map(([r, h]): [number, number] => [r - 0.003, h + 0.003]),
          [0.025, 0.688],
          [0, 0.688],
        ],
        [0, 1, 0],
        0xd5d8d4,
        96,
      );
      metal.turn(p(0, 0, v), [
        [0, 0.688],
        [0.031, 0.689],
        [0.029, 0.692],
        [0.023, 0.692],
        [0.02, 0.69],
        [0, 0.691],
      ]);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          u = 0.014 * Math.cos(a),
          z = v + 0.014 * Math.sin(a);
        trim.pipe(p(u, 0.69, z), p(u, 0.6915, z), 0.004, iron, 12);
      }
      metal.rod(p(0, 0.69, v), p(0, 0.694, v), 0.005, 0x868887, 8);
      // Bottle trap, slip collars and the wall escutcheon.
      const axis: Point = [-side, 0, 0];
      metal.turn(p(0, 0, v), [
        [0, 0.352],
        [0.023, 0.352],
        [0.031, 0.36],
        [0.031, 0.375],
        [0.033, 0.376],
        [0.033, 0.383],
        [0.031, 0.385],
        [0.031, 0.479],
        [0.028, 0.486],
        [0.023, 0.486],
        [0.023, 0.51],
        [0.018, 0.51],
        [0.018, 0.645],
        [0.028, 0.645],
        [0.028, 0.664],
        [0.024, 0.664],
        [0.024, 0.689],
      ]);
      metal.rod(p(0, 0.447, 0.218), p(0, 0.447, v), 0.0185);
      metal.turn(
        p(0, 0.447, 0.22),
        [
          [0.048, 0],
          [0.048, 0.008],
          [0.046, 0.012],
          [0.026, 0.016],
          [0.023, 0.019],
          [0.018, 0.019],
        ],
        axis,
      );

      // Smooth 24 mm gooseneck, tapered union and a threaded aerator.
      metal.turn(
        p(0, 1.117, 0.25),
        [
          [0.039, 0],
          [0.039, 0.008],
          [0.037, 0.011],
          [0.02, 0.015],
          [0.018, 0.019],
          [0.018, 0.04],
          [0.016, 0.043],
          [0.012, 0.044],
        ],
        axis,
      );
      const elbow = Array.from({ length: 13 }, (_, i) =>
        p(0, 1.064 + 0.053 * Math.cos((i * Math.PI) / 24), 0.466 + 0.053 * Math.sin((i * Math.PI) / 24)),
      );
      metal.bend([p(0, 1.117, 0.288), p(0, 1.117, 0.448), ...elbow, p(0, 1.061, v)], 0.012);
      metal.turn(p(0, 0, v), [
        [0.008, 1.035],
        [0.012, 1.035],
        [0.013, 1.037],
        [0.013, 1.048],
        [0.011, 1.049],
        [0.011, 1.051],
        [0.012, 1.052],
        [0.012, 1.065],
      ]);
      trim.pipe(p(0, 1.034, v), p(0, 1.037, v), 0.008, iron, 24);
      // Recessed timer valve with a separate seal and plunger.
      const button = p(-0.138, 1.117, 0.249);
      metal.turn(
        button,
        [
          [0.045, 0],
          [0.045, 0.01],
          [0.043, 0.013],
          [0.028, 0.019],
          [0.027, 0.022],
          [0.026, 0.033],
          [0.024, 0.035],
          [0.019, 0.035],
          [0.018, 0.034],
        ],
        axis,
      );
      metal.rod(p(-0.138, 1.117, 0.279), p(-0.138, 1.117, 0.284), 0.02, 0x292f30);
      metal.turn(
        button,
        [
          [0.016, 0.031],
          [0.016, 0.047],
          [0.015, 0.05],
          [0.014, 0.051],
          [0, 0.052],
        ],
        axis,
      );
      metal.build();
      contact(0, 0.851, v, 0.548, 0.165, 0.52);
      contact(0, 1.142, 0.393, 0.055, 0.108, 0.281);
    }
    return { seat, pot, fountain };
  }

  // Leave the transverse drain clear of both anchor plates.
  const start = bay(3.15, 0, 1.615, 1, 0);
  start.seat(true);
  start.pot(1.41, 0.318, 0.239, 0x96583e);

  const roofs = neighbourhood();
  if (hasIntake) {
    const intake = roofs.find((r) => r.d === 22 && r.use === 'loggia')!;
    const water = bay(
      intake.x - intake.width / 2 + 0.61,
      intake.y + 2.7 * intake.dy,
      intake.d + 2.7,
      -1,
      intake.dy,
    );
    water.fountain();
    water.pot(1.125, 0.086, 0.23, 0x956044);
  }

  const arcade = districts.find((z) => z.kind === 'arcade')!;
  const gallery = roofs.find((r) => r.d === arcade.start + 11 && r.use === 'loggia')!;
  const { x, y, d, width, depth, side, dy } = gallery;
  // Centre on the first clear span of the outer colonnade, allowing
  // another half pot at the upstream end, including on mirrored runs.
  const pitch = (depth - 1.62) / Math.round(depth / 5);
  const center = 0.81 + pitch / 2 + 0.25;
  const shade = bay(x + side * (width / 2 - 0.61), y + center * dy, d + center, side, dy);
  shade.seat(false);
  shade.pot(side * 1.349, 0.308, 0.251, lake);
}
