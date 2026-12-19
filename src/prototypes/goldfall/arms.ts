import * as T from 'three';
import type { part } from './stargazer';

type Piece = ReturnType<typeof part>;
type Section = [x: number, y: number, z: number, width: number, depth: number];
const V = T.Vector3;

// Loft elliptical cross-sections along the bones. Width follows the knuckle
// line, while depth is measured towards the back of the hand.
function loft(body: Piece, colour: number, sections: Section[], back: T.Vector3, cloth = false) {
  const curve = new T.CatmullRomCurve3(
    sections.map(([x, y, z]) => new V(x, y, z)),
    false,
    'catmullrom',
  );
  const shape = new T.CatmullRomCurve3(
    sections.map(([, , , w, d]) => new V(w, d, 0)),
    false,
    'catmullrom',
  );
  const rings = (sections.length - 1) * 5,
    sides = cloth ? 36 : 20;
  const g = new T.LatheGeometry(
    Array.from({ length: rings + 1 }, (_, i) => new T.Vector2(1, i)),
    sides,
  );
  const pos = g.attributes.position;
  for (let i = 0; i <= rings; i++) {
    const t = i / rings,
      p = curve.getPoint(t),
      dir = curve.getTangent(t);
    const across = dir.clone().cross(back).normalize(),
      out = across.clone().cross(dir).normalize();
    const { x: w, y: d } = shape.getPoint(t);
    for (let j = 0; j <= sides; j++) {
      const a = (2 * Math.PI * j) / sides;
      const fold = cloth ? 1 + 0.06 * Math.sin(9 * a + 5 * t) + 0.034 * Math.sin(4 * a - 20 * t) : 1;
      const point = p
        .clone()
        .addScaledVector(across, w * Math.cos(a) * fold)
        .addScaledVector(out, d * Math.sin(a) * fold);
      pos.setXYZ(j * (rings + 1) + i, point.x, point.y, point.z);
    }
  }
  g.computeVertexNormals();
  body.add(g, colour, 0, 0, 0);
  // Soft contact shadows at the cuff opening and where the fingers join.
  const tint = g.attributes.color;
  for (let i = 0; i < tint.count; i++) {
    const t = (i % (rings + 1)) / rings;
    const gain = cloth
      ? 0.85 + 0.16 * Math.cos(t * 23) - 0.35 * T.MathUtils.smoothstep(t, 0.91, 1)
      : sections.length > 7
        ? 0.56 + 0.48 * T.MathUtils.smoothstep(t, 0.14, 0.6)
        : 0.74 + 0.33 * T.MathUtils.smoothstep(t, 0, 0.52);
    tint.setXYZ(i, tint.getX(i) * gain, tint.getY(i) * gain, tint.getZ(i) * gain);
  }
}

// A hollow socket with a transverse pin. Its opening follows the back
// of the hand, independent of the camera and the angle of the forearm.
function wristJoint(body: Piece, center: T.Vector3, axis: T.Vector3, s: number) {
  const radius = 0.052;
  const rotation = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.clone().normalize());
  function install(geometry: T.BufferGeometry, c: number) {
    body.add(geometry.applyQuaternion(rotation), c, center.x, center.y, center.z);
  }
  const shell = new T.SphereGeometry(radius, 32, 22, 0, 2 * Math.PI, 0.42, Math.PI - 0.42);
  install(shell, 0x6685a1);
  const recess = new T.LatheGeometry(
    [
      [0.0215, 0.0475],
      [0.019, 0.045],
      [0.016, 0.028],
      [0, 0.028],
    ].map(([r, h]) => new T.Vector2(r, h)),
    32,
  );
  install(recess, 0x142436);
  const pin = new T.CylinderGeometry(0.004, 0.004, 0.038, 10)
    .rotateZ(Math.PI / 2)
    .rotateY(-s * 0.55)
    .translate(0, 0.041, 0);
  install(pin, 0x94856a);
}

// Rigid phalanges meet over smaller rounded cores. Keep the blue shell
// continuous at the tips and leave narrow shadow lines at each flexion point.
function porcelainDigit(body: Piece, sections: Section[], back: T.Vector3, thumb = false) {
  const path = new T.CatmullRomCurve3(
    sections.map(([x, y, z]) => new V(x, y, z)),
    false,
    'catmullrom',
  );
  const radius = thumb ? 0.018 : sections[1][3];
  const cuts = thumb ? [0, 0.32, 0.68, 1] : [0, 0.18, 0.53, 0.79, 1];
  const length = path.getLength();
  const at = (f: number) => radius * (1.06 - 0.36 * f);
  for (let j = 1; j < cuts.length; j++) {
    const start = cuts[j - 1],
      end = cuts[j];
    const halfGap = Math.min(0.034, (radius * 0.105) / length);
    const a = j === 1 ? 0 : start + halfGap,
      b = end === 1 ? 1 : end - halfGap;
    const profile: Section[] = [];
    for (const [u, scale] of [
      [0, 0.93],
      [0.11, 1],
      [0.48, 0.97],
      [0.85, 0.98],
      [1, end === 1 ? 0 : 0.93],
    ]) {
      const f = a + (b - a) * u;
      const point = path.getPointAt(f);
      const r = at(f) * scale;
      profile.push([point.x, point.y, point.z, r, r * 0.94]);
    }
    loft(body, 0x829bb4, profile, back);
    if (end !== 1) {
      const p = path.getPointAt(end),
        r = at(end) * 0.93;
      body.oval(0x617e99, p.x, p.y, p.z, r, r, r);
    }
  }
  const tip = path.getPointAt(0.918);
  const normal = back.clone().normalize();
  const along = path.getTangentAt(0.918);
  const width = along.clone().cross(normal).normalize();
  const nail = new T.SphereGeometry(1, 12, 8).scale(radius * 0.48, radius * 0.62, radius * 0.15);
  const up = width.clone().cross(along);
  nail.applyMatrix4(new T.Matrix4().makeBasis(width, along, up));
  tip.addScaledVector(up, radius * 0.64);
  body.add(nail, 0x96aebe, tip.x, tip.y, tip.z);
}

export function seatedArms(body: Piece) {
  const skin = 0x7895ad;
  for (const s of [-1, 1]) {
    for (const raised of [true, false]) {
      const back = raised ? new V(0.48 * s, 0.39, 1) : new V(0, 0.72, 1);
      // Two separate elbows sit inside the mantle. Cloth gathers at the bend,
      // then falls over the proximal forearm instead of ending in rigid rings.
      const elbow = raised ? new V(s * 0.466, 0.54, 0.195) : new V(s * 0.51, 0.51, 0.17);
      const wrist = raised
        ? new V(s * 0.231, 0.654, 0.535)
        : new V(s * 0.175, 0.47 - s * 0.046, 0.717 - s * 0.022);
      const start = raised ? new V(s * 0.35, 1.196, 0.019) : new V(s * 0.397, 0.948, -0.051);
      const sleeve: Section[] = [];
      for (const [t, r] of [
        [0, 0.127],
        [0.42, 0.154],
        [0.75, 0.139],
        [0.91, 0.15],
        [1, 0.143],
      ]) {
        const p = start.clone().lerp(elbow, t);
        sleeve.push([p.x, p.y, p.z, r, r * 0.94]);
      }
      for (const [t, r] of [
        [0.13, 0.139],
        [0.24, 0.127],
        [0.29, 0.117],
        [0.37, 0.122],
        [0.48, 0.099],
        [0.61, 0.105],
        [0.69, 0.099],
        [0.71, 0.091],
        [0.704, 0.078],
        [0.62, 0.067],
      ]) {
        const p = elbow.clone().lerp(wrist, t);
        sleeve.push([p.x, p.y, p.z, r, r * 0.96]);
      }
      loft(body, 0x7b899c, sleeve, new V(s * 0.88, 0.16, 0.42), true);
      const arm: Section[] = [];
      for (const [t, r] of [
        [0.31, 0.073],
        [0.49, 0.071],
        [0.655, 0.067],
        [0.795, 0.058],
        [0.865, 0.053],
        [0.9, 0.056],
        [0.926, 0.052],
        [0.947, 0.037],
      ]) {
        const p = elbow.clone().lerp(wrist, t);
        arm.push([p.x, p.y, p.z, r, r * 0.85]);
      }
      loft(body, skin, arm, back);
      const socket = raised ? new V(0.37 * s, -0.18, 1) : new V(0.27 * s, 0.53, 1);
      wristJoint(body, wrist, socket, s);
      const palm: Section[] = [[wrist.x, wrist.y, wrist.z, 0.038, 0.027]];
      const y = wrist.y,
        z = wrist.z;
      if (raised) {
        palm.push(
          [s * 0.168, 0.682, 0.555, 0.051, 0.031],
          [s * 0.141, 0.705, 0.57, 0.059, 0.03],
          [s * 0.121, 0.728, 0.58, 0.053, 0.024],
          [s * 0.111, 0.739, 0.582, 0.044, 0.014],
          [s * 0.108, 0.742, 0.582, 0.034, 0.003],
        );
      } else {
        palm.push(
          [s * 0.14, y - 0.002, z + 0.023, 0.05, 0.033],
          [s * 0.081, y - 0.017, z + 0.049, 0.065, 0.031],
          [s * 0.044, y - 0.031, z + 0.06, 0.061, 0.024],
          [s * 0.03, y - 0.035, z + 0.064, 0.043, 0.004],
        );
      }
      loft(body, skin, palm, back);
      for (let i = 0; i < 4; i++) {
        const d = raised ? i - 1.5 : 1.5 - i;
        const r = [0.015, 0.0155, 0.014, 0.012][i];
        const tip = [0.856, 0.852, 0.846, 0.823][i];
        const x = [-0.004, 0.008, 0.02, 0.046][i];
        const end = [0.096, 0.111, 0.098, 0.073][i];
        // The knuckles follow the diagonal across the palm. The pinky
        // curls inwards, while the index finger reaches its counterpart.
        const digit: Section[] = raised
          ? [
              [s * (0.136 + 0.017 * d), 0.712 + 0.015 * d, 0.569 - 0.012 * d, r * 1.16, r],
              [s * (0.108 + 0.017 * d), 0.744 + 0.014 * d, 0.581 - 0.012 * d, r, r],
              [s * (0.061 + 0.017 * d), 0.79 + 0.009 * d, 0.601 - 0.014 * d, r * 0.92, r * 0.88],
              [s * (x + 0.021), tip - 0.016, 0.601 - 0.014 * d, r * 0.77, r * 0.75],
              [s * (x + 0.006), tip - 0.004, 0.592 - 0.014 * d, r * 0.66, r * 0.63],
              [s * x, tip, 0.589 - 0.014 * d, 0, 0],
            ]
          : [
              [s * 0.065, y - 0.024 + 0.023 * d, z + 0.054 - 0.016 * d, r * 1.12, r],
              [s * 0.022, y - 0.037 + 0.022 * d, z + 0.071 - 0.017 * d, r, r],
              [
                -s * end * 0.42,
                y - 0.055 + 0.021 * d + s * 0.008,
                z + 0.083 - 0.016 * d,
                r * 0.95,
                r * 0.95,
              ],
              [
                -s * end * 0.79,
                y - 0.076 + 0.022 * d + s * 0.014,
                z + 0.089 - 0.014 * d,
                r * 0.78,
                r * 0.78,
              ],
              [-s * end, y - 0.094 + 0.024 * d + s * 0.017, z + 0.086 - 0.013 * d, r * 0.62, r * 0.64],
              [-s * (end + 0.006), y - 0.098 + 0.024 * d + s * 0.017, z + 0.085 - 0.013 * d, 0, 0],
            ];
        porcelainDigit(body, digit, back);
      }
      const thumb: Section[] = raised
        ? [
            [s * 0.167, 0.683, 0.554, 0.033, 0.026],
            [s * 0.125, 0.673, 0.541, 0.026, 0.025],
            [s * 0.077, 0.692, 0.561, 0.02, 0.019],
            [s * 0.032, 0.704, 0.579, 0.015, 0.015],
            [s * 0.013, 0.709, 0.581, 0, 0],
          ]
        : [
            [s * 0.126, y + 0.014, z + 0.026, 0.028, 0.028],
            [s * 0.084, y + 0.023, z + 0.043, 0.022, 0.02],
            [s * 0.027, y + 0.014, z + 0.062, 0.018, 0.016],
            [-s * 0.007, y + 0.004, z + 0.063, 0.013, 0.012],
            [-s * 0.016, y - 0.001, z + 0.065, 0, 0],
          ];
      porcelainDigit(body, thumb, back, true);
    }
  }
}
