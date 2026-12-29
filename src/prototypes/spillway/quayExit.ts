import {
  CurvePath,
  ExtrudeGeometry,
  LineCurve3,
  Path,
  QuadraticBezierCurve3,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type casting, pale, steel } from './casting';

type Point = [number, number, number];
type Forms = ReturnType<typeof casting>;

export function quayExit(forms: Forms, x: number, y: number, d: number, side: number) {
  accessDoors(forms, x, y, d, side);
}
export function towerDoor(forms: Forms, x: number, y: number, d: number, side: number, grilleD: number) {
  accessDoors(forms, x, y, d, side, grilleD);
}

// u runs from meeting stile to hinges, h from the paving, v out of the reveal.
// On the narrow inspection walk the single leaf is centred on d and turned
// to face the handrail. Recess it 36 mm further into the wall for clearance.
function accessDoors(forms: Forms, x: number, y: number, d: number, side: number, grilleD?: number) {
  const single = grilleD !== undefined;
  const { rock, trim, wired } = forms.at(d);
  const p = (u: number, h: number, v: number): Point =>
    single ? [x - side * (v - 0.036), y + h, -d - u + 0.513] : [x + u * side, y + h, -d - v];
  const seal = 0x162126,
    casework = 0x435455,
    enamel = 0x87968c,
    nickel = 0xb2b9b3,
    zinc = 0x85918f;
  // Give pressed pieces a rolled edge where they are within arm's reach.
  function box(
    u: number,
    h: number,
    v: number,
    w: number,
    height: number,
    depth: number,
    c: number,
    bevel = 0,
  ) {
    if (!bevel || (single && bevel < 0.01)) {
      const [X, H, Z] = p(u, h, v);
      trim.box(X, H + height * 0.5, Z, single ? depth : w, height, single ? w : depth, c);
      return;
    }
    const g = new RoundedBoxGeometry(w, height, depth, 1, bevel);
    if (single) g.rotateY((side * Math.PI) / 2);
    g.translate(...p(u, h, v));
    trim.add(g, c, w, height);
  }
  function face(
    u: number,
    h: number,
    v: number,
    w: number,
    l: number,
    c: number,
    lo = 1,
    hi = lo,
    batch = trim,
  ) {
    const du = side * w * 0.5;
    batch.face(
      p(u + du, h - l * 0.5, v),
      p(u - du, h - l * 0.5, v),
      p(u - du, h + l * 0.5, v),
      p(u + du, h + l * 0.5, v),
      c,
      lo,
      hi,
    );
  }
  function cap(u: number, h: number, v: number, r = 0.006) {
    trim.pipe(p(u, h, v - 0.001), p(u, h, v + 0.002), r, nickel, 12);
    face(u, h, v + 0.0022, r * 1.12, r * 0.27, casework);
  }

  if (single) {
    // The tower has no covered landing. A folded head flashing and two
    // braced outriggers carry a narrow rain hood back into the concrete.
    box(0.513, 1.205, 0.008, 1.245, 2.41, 0.046, seal);
    box(0.513, 0.013, 0.101, 1.095, 0.026, 0.169, nickel);
    for (const z of [0.121, 0.145, 0.169]) box(0.513, 0.026, z, 1.042, 0.002, 0.009, casework);
    for (const end of [-0.053, 1.079]) {
      box(end, 1.145, 0.07, 0.103, 2.29, 0.116, casework);
      box(end, 1.145, 0.132, 0.065, 2.29, 0.023, zinc);
      box(end, 2.396, 0.074, 0.06, 0.184, 0.127, casework);
      trim.pipe(p(end, 2.339, 0.129), p(end, 2.47, 0.323), 0.016, zinc, 12);
    }
    box(0.513, 2.356, 0.069, 1.242, 0.132, 0.104, casework);
    box(0.513, 2.303, 0.128, 1.189, 0.034, 0.035, zinc);
    box(0.513, 2.487, 0.205, 1.424, 0.038, 0.416, zinc);
    box(0.513, 2.452, 0.404, 1.426, 0.045, 0.02, casework);
    box(0.513, 2.432, 0.196, 0.638, 0.077, 0.068, seal);
    box(0.513, 2.411, 0.229, 0.564, 0.032, 0.018, zinc);
    face(0.513, 2.411, 0.2383, 0.531, 0.023, 0xffebb8, 3.4);
    doorLeaf(1);
    intake(grilleD);
    return;
  }

  // Recessed black stop, steel threshold with traction inserts and the
  // folded head casing. The gasket remains visible through the door gaps.
  box(0, 1.26, 0.006, 2.34, 2.52, 0.05, seal);
  box(0, 0.013, 0.106, 2.12, 0.026, 0.205, nickel, 0.006);
  for (const z of [0.125, 0.148, 0.171]) box(0, 0.026, z, 2.055, 0.002, 0.009, casework);
  box(0, 2.405, 0.064, 2.34, 0.23, 0.114, casework);
  box(0, 2.303, 0.128, 2.11, 0.034, 0.035, zinc);
  box(0, 2.517, 0.201, 2.975, 0.021, 0.129, zinc);
  box(0, 2.496, 0.261, 2.975, 0.024, 0.01, casework);
  // A weatherproof bulkhead held under the drip by two lugs. The lens
  // faces the landing as well as the runner looking up from underneath.
  for (const r of [-1, 1]) box(r * 0.39, 2.408, 0.149, 0.059, 0.084, 0.065, steel);
  box(0, 2.411, 0.198, 1.047, 0.114, 0.083, seal, 0.012);
  box(0, 2.404, 0.241, 0.994, 0.09, 0.022, zinc, 0.006);
  face(0, 2.403, 0.2522, 0.918, 0.067, 0xffebb8, 3.75, 4.65);
  box(0, 2.356, 0.212, 0.916, 0.008, 0.044, 0xe5ddbc);
  trim.face(
    p(-0.458 * side, 2.3515, 0.234),
    p(0.458 * side, 2.3515, 0.234),
    p(0.458 * side, 2.3515, 0.19),
    p(-0.458 * side, 2.3515, 0.19),
    0xffe1b0,
    4.3,
    4.3,
  );
  for (const r of [-1, 1]) {
    cap(r * 0.479, 2.403, 0.252);
    // Concrete returns butt into the stone lintel. The rail bolts to the
    // heavy return, leaving both hinges and pull-side clearance unobstructed.
    rock.box(x + side * r * 1.344, y + 2.52, -d - 0.063, 0.302, 2.52, 0.178, pale);
    box(r * 1.111, 1.145, 0.055, 0.164, 2.29, 0.146, casework);
    box(r * 1.075, 1.145, 0.127, 0.049, 2.29, 0.033, zinc);
    box(r * 1.18, 1.26, 0.121, 0.028, 2.52, 0.05, steel);
    for (const h of [0.51, 1.04]) {
      const u = r * 1.4;
      trim.pipe(p(u, h, 0.151), p(u, h, 0.166), 0.086, casework, 32);
      trim.pipe(p(u, h, 0.165), p(u, h, 0.219), 0.054, zinc, 28);
      trim.pipe(p(u, h, 0.207), p(u, h, 0.236), 0.048, steel, 28);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        cap(u + 0.069 * Math.sin(a), h + 0.069 * Math.cos(a), 0.166, 0.009);
      }
    }
    doorLeaf(r);
  }

  function intake(at: number) {
    // Recess the dark intake behind two channels. The inside lips of the
    // channels cover the cut ends of the sheet-metal blades on both sides.
    const u = 0.513 + at - d;
    box(u, 1.25, 0.024, 1.24, 1.234, 0.04, seal);
    box(u, 1.25, 0.051, 0.041, 1.146, 0.018, steel);
    for (const k of [-1, 1]) {
      box(u + k * 0.579, 1.25, 0.093, 0.066, 1.156, 0.164, casework);
      box(u + k * 0.571, 1.25, 0.175, 0.069, 1.17, 0.014, zinc);
      for (const h of [0.736, 1.25, 1.764]) cap(u + k * 0.571, h, 0.182, 0.008);
    }
    box(u, 1.842, 0.098, 1.223, 0.045, 0.171, casework);
    box(u, 1.867, 0.109, 1.27, 0.016, 0.205, zinc);
    box(u, 1.85, 0.207, 1.27, 0.021, 0.01, steel);
    box(u, 0.661, 0.094, 1.223, 0.039, 0.162, casework);
    box(u, 0.645, 0.178, 1.245, 0.021, 0.038, zinc);
    for (const k of [-1, 1]) face(u + k * 0.436, 0.657, 0.1755, 0.101, 0.01, seal);
    // Rain runs down the sloping web to a turned drip edge. A second
    // bend at the high edge keeps splash from reaching the duct.
    const blade = new Shape()
      .moveTo(-side * 0.019, 0.09)
      .lineTo(-side * 0.029, 0.09)
      .lineTo(-side * 0.029, 0.076)
      .lineTo(-side * 0.116, 0.019)
      .lineTo(-side * 0.116, 0.002)
      .lineTo(-side * 0.108, 0.002)
      .lineTo(-side * 0.108, 0.005)
      .lineTo(-side * 0.113, 0.005)
      .lineTo(-side * 0.113, 0.017)
      .lineTo(-side * 0.026, 0.074)
      .lineTo(-side * 0.026, 0.087)
      .lineTo(-side * 0.019, 0.087);
    blade.closePath();
    const fold = new ExtrudeGeometry(blade, { depth: 1.102, bevelEnabled: false });
    for (let i = 0; i < 11; i++) {
      const slat = fold.clone().translate(x, y + 0.688 + i * 0.103, -at - 0.551);
      trim.add(slat, 0x667777, 1, 1);
    }
    fold.dispose();
  }
  function doorLeaf(r: number) {
    // Extrude the entire leaf with its vision cutout so the grain runs
    // continuously across the steel and into the folded rim of the opening.
    const s = side * r;
    const leaf = new Shape();
    leaf
      .moveTo(s * 0.007, 0.035)
      .lineTo(s * 1.019, 0.035)
      .lineTo(s * 1.019, 2.279)
      .lineTo(s * 0.007, 2.279)
      .closePath();
    const opening = new Path();
    opening
      .moveTo(s * 0.177, 1.211)
      .lineTo(s * 0.177, 1.985)
      .lineTo(s * 0.495, 1.985)
      .lineTo(s * 0.495, 1.211)
      .closePath();
    leaf.holes.push(opening);
    const skin = new ExtrudeGeometry(leaf, {
      depth: 0.046,
      bevelSegments: 2,
      bevelThickness: 0.002,
      bevelSize: 0.002,
    });
    if (single) skin.rotateY((side * Math.PI) / 2);
    skin.translate(...p(0, 0, 0.08));
    trim.add(skin, enamel, 1, 1);
    const u = r * 0.336;
    face(u, 1.598, 0.049, 0.314, 0.77, 0x6c8a87, 0.21, 1.18, wired);
    for (const k of [-1, 1]) {
      box(u + k * 0.152, 1.598, 0.065, 0.013, 0.77, 0.034, seal);
      box(u, 1.598 + k * 0.38, 0.065, 0.291, 0.013, 0.034, seal);
      box(u + k * 0.168, 1.598, 0.084, 0.031, 0.825, 0.024, casework, 0.003);
      box(u, 1.598 + k * 0.398, 0.084, 0.305, 0.029, 0.024, casework, 0.003);
      if (!single) for (const h of [1.221, 1.598, 1.975]) cap(u + k * 0.168, h, 0.096, 0.004);
    }
    // Three pinned hinge barrels, each welded to two separately fixed leaves.
    for (const h of [0.263, 1.246, 2.099]) {
      box(r * 0.995, h, 0.088, 0.064, 0.136, 0.014, casework, 0.003);
      box(r * 1.046, h, 0.142, 0.039, 0.136, 0.013, casework, 0.002);
      box(r * 1.021, h, 0.116, 0.014, 0.136, 0.062, casework);
      for (let j = -1; j <= 1; j++) {
        const t = h + j * 0.045;
        trim.pipe(
          p(r * 1.03, t - 0.022, 0.149),
          p(r * 1.03, t + 0.022, 0.149),
          0.014,
          j === 0 ? zinc : nickel,
          20,
        );
      }
      if (!single) for (const offset of [-0.046, 0.046]) cap(r * 0.98, h + offset, 0.095, 0.0055);
    }
    box(r * 0.513, 0.192, 0.0845, 0.945, 0.293, 0.005, zinc, 0.002);
    if (!single)
      for (const offset of [-0.441, 0, 0.441])
        for (const h of [0.068, 0.316]) cap(r * (0.513 + offset), h, 0.087, 0.005);

    if (single) {
      // Locking lever with a short returned tip on the exposed side.
      box(0.108, 1.021, 0.089, 0.091, 0.246, 0.016, casework);
      for (const h of [0.917, 1.126]) cap(0.108, h, 0.097);
      trim.pipe(p(0.108, 0.966, 0.096), p(0.108, 0.966, 0.106), 0.021, zinc, 16);
      face(0.108, 0.966, 0.1065, 0.004, 0.018, seal);
      trim.pipe(p(0.108, 1.065, 0.096), p(0.108, 1.065, 0.121), 0.034, zinc, 20);
      const at = (u: number, v: number) => new Vector3(...p(u, 1.065, v));
      const lever = new CurvePath<Vector3>();
      lever.add(new LineCurve3(at(0.108, 0.118), at(0.108, 0.135)));
      lever.add(new QuadraticBezierCurve3(at(0.108, 0.135), at(0.108, 0.158), at(0.131, 0.158)));
      lever.add(new LineCurve3(at(0.131, 0.158), at(0.231, 0.158)));
      lever.add(new QuadraticBezierCurve3(at(0.231, 0.158), at(0.254, 0.158), at(0.254, 0.135)));
      lever.add(new LineCurve3(at(0.254, 0.135), at(0.254, 0.121)));
      trim.add(new TubeGeometry(lever, 26, 0.013, 14, false), nickel, 0.082, lever.getLength());
      trim.pipe(p(0.254, 1.065, 0.12), p(0.254, 1.065, 0.123), 0.0129, nickel, 14);
      return;
    }

    // Through-bolted latch and hinge-end support carry the sprung steel
    // touch pad clear of its recessed channel. Rubber isolators show at rest.
    const grip = 1.035;
    box(r * 0.506, grip, 0.098, 0.794, 0.089, 0.033, seal, 0.007);
    for (const end of [0.117, 0.895]) {
      const q = r * end;
      box(q, grip, 0.091, 0.131, 0.172, 0.019, zinc, 0.005);
      for (const k of [-1, 1]) cap(q, grip + k * 0.069, 0.1005);
      box(q, grip, 0.122, 0.105, 0.117, 0.059, casework, 0.009);
      box(q, grip, 0.155, 0.082, 0.073, 0.04, seal, 0.006);
      box(q, grip, 0.171, 0.078, 0.066, 0.028, nickel, 0.006);
    }
    box(r * 0.506, grip, 0.183, 0.815, 0.075, 0.038, nickel, 0.012);
    box(r * 0.506, grip - 0.017, 0.202, 0.726, 0.005, 0.002, casework);
    if (r === 1) {
      trim.pipe(p(0.117, 1.164, 0.081), p(0.117, 1.164, 0.093), 0.025, casework);
      trim.pipe(p(0.117, 1.164, 0.092), p(0.117, 1.164, 0.098), 0.018, nickel);
      face(0.117, 1.164, 0.0983, 0.003, 0.018, seal);
    }
    // Return mechanism between the pressed head section and the leaf.
    box(r * 0.717, 2.179, 0.121, 0.336, 0.082, 0.079, zinc, 0.012);
    box(r * 0.4, 2.305, 0.155, 0.102, 0.032, 0.031, steel, 0.003);
    const pin = (a: number, h: number, v: number) => p(a * r, h, v);
    trim.pipe(pin(0.749, 2.215, 0.133), pin(0.749, 2.262, 0.133), 0.017, casework);
    trim.pipe(pin(0.749, 2.248, 0.133), pin(0.56, 2.248, 0.227), 0.012, nickel, 16);
    trim.pipe(pin(0.56, 2.229, 0.227), pin(0.56, 2.285, 0.227), 0.017, casework);
    trim.pipe(pin(0.56, 2.269, 0.227), pin(0.4, 2.269, 0.156), 0.011, zinc, 16);
    trim.pipe(pin(0.4, 2.256, 0.156), pin(0.4, 2.298, 0.156), 0.015, steel, 20);
  }
}
