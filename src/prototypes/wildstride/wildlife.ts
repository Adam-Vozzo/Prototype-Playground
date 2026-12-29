import * as T from 'three';
import { Batch, type Point } from './mesh';
import { type Workshop, workshop, sides, ease, loft, PI, gilt, red, ink, cos, sin } from './waycraft';
import type { TrailGround } from './gait';

// Local +Z is the nose. The only white deer is the hind carrying Siv's post.
// Wild deer have a warm back, pale muzzle, dark hooves and a flashing tail.
export function deer(w: Workshop, hind: boolean, rack?: boolean) {
  const coat = hind
      ? 0xeee0c1
      : [0xae572f, 0x9a4a26, 0x965237, 0x8c452e, 0xbc703c, 0x92492b, 0x996443, 0xa36b42][w.region],
    haunch = hind ? 0xccbaa4 : 0x763d2d,
    belly = hind ? 0xbda58b : 0x64372b,
    moon = hind ? 0xfff5d6 : 0xf5cf99,
    mist = hind ? 0xffedd4 : 0xc57840;
  const antlers = !hind && (rack ?? w.rand() > 0.6);
  const torso = new Batch(true);
  for (const d of sides) {
    loft(torso, [
      [0.94, 0.1, 0.11, haunch, d * 0.194, 0.348],
      [1.12, 0.16, 0.2, coat, d * 0.183, 0.35],
      [1.38, 0.193, 0.241, coat, d * 0.184, 0.328],
      [1.62, 0.11, 0.19, coat, d * 0.157, 0.27],
    ]);
    loft(torso, [
      [0.91, 0.112, 0.13, haunch, d * 0.225, -0.744],
      [1.13, 0.17, 0.207, coat, d * 0.208, -0.703],
      [1.44, 0.226, 0.291, coat, d * 0.19, -0.72],
      [1.6, 0.174, 0.208, coat, d * 0.178, -0.72],
    ]);
  }
  loft(
    torso,
    [
      [0.965, 0.136, 0.42, belly, 0, -0.131],
      [1.088, 0.274, 0.74, haunch, 0, -0.16],
      [1.372, 0.401, 0.967, coat, 0, -0.218],
      [1.585, 0.363, 0.913, mist, 0, -0.242],
      [1.707, 0.248, 0.798, mist, 0, -0.21],
      [1.761, 0.073, 0.59, mist, 0, -0.19],
    ],
    12,
  );
  for (const d of sides) {
    for (let i = 0; i < 8; i++) {
      const z = -0.75 + i * 0.153;
      torso.rock(
        d * 0.362 * Math.sqrt(1 - ((z + 0.23) / 0.935) ** 2),
        1.53 + 0.067 * sin(i * 2.6),
        z,
        0.032,
        0.052,
        0.058,
        moon,
      );
    }
  }
  const body = w.place(torso);
  const brush = new Batch(true);
  brush.beam([0, 0, 0], [0, -0.342, -0.339], 0.122, 0.052, moon);
  const tail = w.place(brush, [0, 1.598, -0.99], body);

  // Turn the body three quarters but hold the eyes toward the approaching player.
  const neck = new Batch(true);
  loft(
    neck,
    [
      [-0.398, 0.214, 0.231, haunch, 0, 0.08],
      [-0.155, 0.322, 0.342, coat, 0, 0.107],
      [0.118, 0.295, 0.333, mist, 0, 0.17],
      [0.476, 0.198, 0.266, coat, 0, 0.286],
      [0.84, 0.188, 0.178, mist, 0, 0.404],
    ],
    9,
  );
  for (let i = 0; i < 7; i++) {
    const d = ((i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2)) / 3;
    neck.beam(
      [0.197 * d, 0.404, 0.42 - 0.092 * Math.abs(d)],
      [0.19 * d, -0.225 + 0.122 * Math.abs(d), 0.47 - 0.17 * Math.abs(d)],
      0.094,
      0.014,
      i % 3 ? mist : moon,
    );
  }
  if (hind) {
    neck.beam([0, 0.26, 0.204], [0, 0.42, 0.246], 0.309, 0.276, 0x653c29, 10);
    neck.beam([0, 0.29, 0.208], [0, 0.31, 0.214], 0.316, 0.313, 0xc98747, 10);
    neck.box(0, 0.166, 0.526, 0.294, 0.273, 0.08, 0x6f3927);
    neck.box(0, 0.19, 0.575, 0.3, 0.143, 0.035, 0x9d5835);
    for (const d of sides) {
      neck.beam([d * 0.071, 0.19, 0.6], [d * 0.128, 0.236, 0.6], 0.022, 0.007, gilt, 5);
      neck.beam([d * 0.071, 0.19, 0.6], [d * 0.024, 0.219, 0.6], 0.022, 0.01, gilt, 5);
    }
    if (w.region > 0) neck.beam([0.121, 0.18, 0.608], [0.191, -0.041, 0.657], 0.042, 0.017, red);
  }
  const mane = w.place(neck, [0, 1.39, 0.282], body);
  const head = new Batch(true);
  loft(
    head,
    [
      [-0.186, 0.117, 0.178, haunch, 0, 0.378],
      [-0.079, 0.175, 0.366, coat, 0, 0.24],
      [0.078, 0.245, 0.334, mist, 0, 0.139],
      [0.265, 0.203, 0.235, moon, 0, 0.055],
      [0.306, 0.149, 0.17, mist, 0, 0.063],
      [0.343, 0.062, 0.084, mist, 0, 0.065],
    ],
    9,
  );
  head.beam([0, 0.113, 0.331], [0, -0.06, 0.562], 0.133, 0.1, moon);
  head.rock(0, -0.051, 0.576, 0.126, 0.115, 0.116, ink);

  const eyes = new Batch(true);
  for (const d of sides) {
    head.beam([d * 0.15, 0.079, 0.239], [d * 0.216, 0.083, 0.299], 0.066, 0.049, ink);
    eyes.rock(d * 0.233, 0.106, 0.318, 0.016, 0.017, 0.018, 0xffedbe);
    if (!antlers) continue;
    // Each palm rises behind the ears. The brow tines reach forward.
    const points: Point[] = [
      [0.136 * d, 0.23, 0.03],
      [0.372 * d, 0.577, -0.081],
      [0.733 * d, 0.749, -0.187],
      [1.04 * d, 1.004, -0.181],
      [1.157 * d, 1.457, -0.045],
    ];
    for (let i = 1; i < points.length; i++) {
      head.beam(
        points[i - 1],
        points[i],
        0.13 - 0.021 * i,
        0.109 - 0.021 * i,
        i === 1 ? haunch : i === 2 ? mist : moon,
        6,
      );
    }
    for (const [from, x, y, z] of [
      [1, 0.43, 0.92, 0.187],
      [1, 0.262, 1.043, -0.03],
      [2, 0.705, 1.238, -0.221],
      [2, 1.054, 0.912, -0.441],
      [3, 1.362, 1.246, -0.281],
      [3, 0.942, 1.568, -0.041],
    ]) {
      const a = points[from];
      const tip: Point = [d * x, y + w.rand() * 0.092, z];
      const bend: Point = [
        a[0] * 0.29 + tip[0] * 0.71,
        a[1] * 0.42 + tip[1] * 0.58,
        a[2] * 0.3 + tip[2] * 0.7,
      ];
      head.beam(a, bend, 0.071, 0.039, moon);
      head.beam(bend, tip, 0.039, 0.006, 0xeec997);
    }
  }
  const crown = w.place(head, [0, 0.767, 0.386], mane);

  w.place(eyes, [0, 0, 0], crown, true);
  const ears = sides.map((d) => {
    const pinna = new Batch(true);
    pinna.beam([0, 0, 0], [d * 0.362, 0.138, -0.126], 0.117, 0.014, mist);
    pinna.tri([d * 0.019, -0.011, 0.095], [d * 0.297, 0.122, -0.051], [d * 0.105, 0.084, 0.042], haunch);
    return w.place(pinna, [d * 0.174, 0.16, 0.092], crown);
  });
  const limbs: {
    d: number;
    front: boolean;
    hip: T.Mesh;
    knee: T.Mesh;
    hoof: T.Mesh;
    top: number;
    low: number;
  }[] = [];
  for (const d of sides)
    for (const front of [false, true]) {
      const top = front ? 0.615 : 0.663,
        low = front ? 0.615 : 0.636;
      const thigh = new Batch(true),
        calf = new Batch(true),
        foot = new Batch(true);
      thigh.beam([0, 0.064, 0], [0, -0.364, 0], front ? 0.141 : 0.197, 0.121, coat);
      thigh.beam([0, -0.232, 0], [0, -top - 0.038, 0], 0.116, 0.062, haunch);
      calf.beam([0, 0.059, 0], [0, -low, 0], 0.072, 0.046, haunch);
      calf.beam([0, -low + 0.082, 0], [0, -low, 0], 0.059, 0.055, moon);
      foot.beam([0, 0.034, 0], [0, -0.117, 0.041], 0.054, 0.078, ink);
      const hip = w.place(thigh, [d * (front ? 0.208 : 0.23), 1.323, front ? 0.38 : -0.755], body);
      const knee = w.place(calf, [0, -top, 0], hip);
      const hoof = w.place(foot, [0, -low, 0], knee);
      limbs.push({ d, front, hip, knee, hoof, top, low });
    }
  function pose(t: number, graze: number, look: number, travel: number, run: number, bound = 0) {
    const phase = travel * 2.63,
      breath = 0.014 * sin(2.34 * t);
    const bounce = run * (0.047 * sin(2 * phase - 0.65) - 0.048 + bound * (-0.056 + 0.08 * sin(phase)));
    body.position.y = breath + bounce - 0.047 * graze;
    body.rotation.x = -0.053 * bound * sin(phase + 0.38);
    tail.rotation.x = 0.85 * run + 0.35 * ease(sin(t * 2.61), 0.81, 1);
    ears.forEach((ear, i) => {
      const twitch = ease(sin(t * 3.17 + i * 1.59), 0.78, 1);
      ear.rotation.z = (i ? 1 : -1) * (0.16 * twitch + 0.58 * run + 0.23 * (1 - graze));
      ear.rotation.y = look * 0.64 + twitch * 0.29;
    });
    mane.rotation.x =
      0.083 + graze * (1.827 + 0.021 * sin(t * 5)) + 0.062 * sin(phase) * run + 0.024 * sin(t * 1.91);
    mane.rotation.y = look * 0.35 + 0.052 * sin(t * 0.85);
    crown.rotation.set(
      0.125 - graze * 0.532 + 0.052 * sin(2.8 * t),
      0.72 * look + 0.14 * sin(t * 0.94),
      0.09 * sin(t * 2.1),
    );
    for (const { d, front, hip, knee, hoof, top, low } of limbs) {
      // A four-beat walk compresses into paired contacts on the escape bound.
      const offset = (front ? 0.22 + bound * 0.25 : 0) + (d === 1 ? 0.5 - bound * 0.386 : 0);
      const cycle = (phase / (2 * PI) + offset) % 1;
      const swing = Math.max(0, (cycle - 0.32) / 0.68);
      const travelZ = ((2 * PI) / 2.63) * (0.16 - cycle + ease(swing, 0, 1));
      const paw = front && d === 1 ? 0.109 * ease(sin(t * 1.67), 0.49, 1) * (1 - run) : 0;
      const dz = (front ? 0.074 : -0.092) + d * 0.084 * (1 - run) + run * travelZ + paw;
      const dy =
        hip.position.y +
        body.position.y -
        body.rotation.x * hip.position.z -
        0.117 -
        run * (0.187 + bound * 0.127) * sin(swing * PI) -
        paw;
      const bend =
        (front ? 1 : -1) *
        Math.acos(T.MathUtils.clamp((dy * dy + dz * dz - top * top - low * low) / (2 * top * low), -1, 1));
      const lift = Math.atan2(-dz, dy) - Math.atan2(low * sin(bend), top + low * cos(bend));
      hip.rotation.x = lift;
      knee.rotation.x = bend;
      hoof.rotation.x = -lift - bend;
    }
  }
  return pose;
}

export function whiteHind(w: Workshop) {
  const pose = deer(w, true);
  w.root.scale.setScalar(0.81);
  w.cues.push((t, p) => {
    const relax = ease(p, 0.04, 0.91),
      graze = 0.52 * ease(sin(t * 0.83), 0.18, 1) * (1 - relax);
    pose(t, graze, 0.31 + 0.22 * sin(t * 0.62), 0, 0);
  });
}
// A trail of cloven prints and the discarded antler stay at the stop. The
// owner lifts its head, turns and bounds away well before the ranger arrives.
export function deerTrail(
  land: TrailGround,
  seed: number,
  area: number,
  side: number,
  at: number,
  shade: T.Mesh,
) {
  const w = workshop(seed, area),
    pose = deer(w, false),
    root = new T.Group();
  root.name = 'Deer tracks';
  const tracks = new Batch();
  const fork: Point[] = [
    [0, 0.072, 0],
    [0.17, 0.108, 0.182],
    [0.402, 0.095, 0.221],
    [0.601, 0.074, 0.167],
    [0.839, 0.046, -0.018],
  ];
  const ivory = 0xe6c396;
  for (let i = 0; i < 4; i++) {
    tracks.beam(fork[i], fork[i + 1], 0.079 - i * 0.014, 0.061 - i * 0.015, ivory);
    if (i > 0) {
      const [x, , z] = fork[i];
      tracks.beam(fork[i], [x - 0.03, 0.134, z - 0.139], 0.053, 0.037, ivory);
      tracks.beam([x - 0.03, 0.134, z - 0.139], [x + 0.032, 0.17, z - 0.297], 0.037, 0.005, 0xffebc4);
    }
  }
  tracks.beam([-0.03, 0.065, -0.049], [0.019, 0.073, 0.016], 0.093, 0.094, 0x93603f);
  const antler = tracks.finish();
  const ax = land.path(at) + side * 1.31,
    az = -at - 1.84;
  antler.position.set(ax, land.height(ax, az), az);
  antler.rotation.y = side < 0 ? PI + 0.32 : 0.32;
  root.add(antler);
  const marks = new Batch();
  for (let i = 0; i < 12; i++) {
    const d = at - 2.4 + i * 0.42,
      z = -d;
    const x = land.path(d) + side * (-1.93 + i * 0.338 + (i % 2 ? 0.122 : -0.122));
    const y = land.height(x, z) + 0.015;
    for (const sign of sides) {
      marks.rock(
        x + sign * 0.046,
        y,
        z + sign * side * 0.029,
        0.038,
        0.012,
        0.105,
        area >= 6 ? 0x788c9e : 0x533824,
        -side * 0.64,
      );
    }
  }
  root.add(marks.finish(), w.root, shade);
  const scale = 0.813;
  w.root.scale.setScalar(scale);
  let escape: number | undefined;
  function update(t: number, reduced: boolean, distance: number) {
    const delta = at - distance;
    // Once startled, keep running even when the ranger stops to inspect the trail.
    if (escape === undefined && delta <= 4.55) escape = delta <= 0 ? t - 5 : t - (4.55 - delta) / 2.02;
    const travel = escape === undefined ? 0 : Math.max(0, t - escape) * 4.66;
    root.visible = Math.abs(delta) < 64;
    const active = travel < 21 && !reduced && root.visible;
    w.root.visible = shade.visible = active;
    if (!active) return;
    const start = ease(delta, 3.9, 5.85),
      alert = ease(delta, 7, 10.4);
    const run = 1 - start;
    const d = at + 0.86 + travel * 0.73;
    const x = land.path(d) + side * (1.36 + travel * 0.82),
      z = -d,
      y = land.height(x, z);
    const yaw = -side * (1.42 + 2.46 * run);
    w.root.rotation.set(0, yaw, 0);
    w.root.position.set(x, y, z);
    shade.position.set(x, y + 0.024, z);
    shade.scale.set(1.83, 1.08, 1);
    pose(t, alert * (0.83 + 0.17 * sin(t * 1.85)), side * (1 - alert) * start, travel / scale, run);
  }
  return { root, update };
}

// The story stops call for different wildlife. Keep the hind in her own
// chapters and use the creatures named by the other scenes.
export function storyWildlife(w: Workshop) {
  if (w.region === 4) {
    for (let i = 0; i < 3; i++) {
      const coat = new Batch(),
        head = new Batch(),
        feet = new Batch();
      coat.rock(0, 0.651, 0, 0.423, 0.413, 0.681, i === 1 ? 0xc1a487 : 0xf4e5c5);
      for (const d of sides)
        for (let j = 0; j < 3; j++) coat.rock(d * 0.23, 0.667, j * 0.32 - 0.33, 0.22, 0.321, 0.276, 0xf2dbb8);
      head.rock(0, 0.037, 0.06, 0.214, 0.246, 0.199, 0x4a3231);
      head.rock(0, -0.065, 0.254, 0.147, 0.129, 0.142, 0x57413c);
      head.rock(0, 0.188, 0.06, 0.23, 0.117, 0.24, 0xf6ead0);
      for (const d of sides) {
        head.beam([d * 0.122, 0.144, 0.053], [d * 0.346, 0.029, 0.018], 0.082, 0.042, 0x5f433d);
        head.rock(d * 0.126, 0.065, 0.219, 0.026, 0.022, 0.027, ink);
        for (const fore of sides)
          feet.beam(
            [d * 0.21, 0.465, fore * 0.294],
            [d * 0.196, 0.005, fore * 0.331],
            0.074,
            0.052,
            0x50312e,
          );
      }
      const animal = w.place(feet, [(i - 1) * 1.046, 0, i === 1 ? 0.514 : -0.53]);
      const wool = w.place(coat, [0, 0, 0], animal);
      const face = w.place(head, [0, 0.753, 0.543], wool);
      animal.rotation.y = (i - 1) * -0.5;
      animal.scale.setScalar(i === 1 ? 0.77 : 1);
      w.cues.push((t) => {
        face.rotation.x = 0.243 + 0.73 * ease(sin(1.31 * t + i * 2), -0.45, 0.74);
        face.rotation.y = 0.4 * sin(t * 0.74 + i);
        face.position.y = 0.68 - 0.328 * face.rotation.x;
        wool.position.y = 0.013 * sin(i + t * 2.25);
      });
    }
  } else if (w.region === 3 || w.region === 7) {
    const winter = w.region === 7;
    // A dark pool behind a lip of fractured glass. Moving silver lines
    // hug the surface, then disappear beneath the fallen slabs of rock.
    const pool = new Batch();
    loft(
      pool,
      [
        [-0.28, 1.44, 0.84, 0x22404c],
        [0.088, 1.67, 1.03, winter ? 0x85bfc5 : 0x376167],
        [0.134, 1.54, 0.972, winter ? 0x96c8c1 : 0x457375],
      ],
      16,
    );
    const water = w.place(pool);
    for (let i = 0; i < 17; i++) {
      const angle = (i * PI * 2) / 17;
      const x = 1.67 * sin(angle),
        z = 0.976 * cos(angle);
      const high = z < -0.4 ? 0.31 + w.rand() * 0.41 : 0.14 + w.rand() * 0.094;
      w.frame.rock(x, 0.083, z, 0.361, high, 0.269, winter ? 0xb2cbd4 : 0x514553, angle);
      if (z < -0.15) {
        w.frame.beam(
          [x, 0.11, z],
          [x * 1.123, 0.263 + high, z - 0.123],
          0.231,
          0.027,
          winter ? 0x97bfcf : 0x577582,
          5,
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const fish = new Batch();
      if (winter) {
        fish.rock(0, 0, 0, 0.199, 0.063, 0.077, 0xe6ebc9);
        fish.tri([-0.121, 0, 0], [-0.283, 0.01, 0.09], [-0.283, 0.01, -0.09], 0xb9c6b2);
      } else {
        for (let j = 0; j < 6; j++) {
          const a = j * 0.103;
          fish.beam(
            [0.234 - a, 0, 0.062 * sin(9 * a)],
            [0.131 - a, 0, 0.062 * sin(9 * (a + 0.103))],
            0.052 - j * 0.007,
            0.045 - j * 0.007,
            0x1e333a,
          );
        }
        fish.rock(0.226, 0.028, 0.032, 0.024, 0.022, 0.025, gilt);
      }
      const f = w.place(fish, [0, 0, 0], water);
      w.cues.push((t) => {
        const u = t * (0.59 + i * 0.043) + i * 2.19;
        f.position.set(
          sin(u) * (1.08 - i * 0.083),
          0.116 + 0.016 * sin(4 * u + i),
          (0.727 - i * 0.088) * cos(u),
        );
        f.rotation.y = u + 0.223 * sin(5 * u);
      });
    }
    if (winter) {
      const crest = new Batch();
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 12;
        const x = 1.511 * cos(a),
          y = 0.16 + 1.7 * sin(a),
          z = -0.52;
        crest.beam([x, 0, z], [x * 1.1, y, z + sin(a) * 0.54], 0.252, 0.17, 0x6d9fb6);
        crest.rock(x * 1.1, y, z + sin(a) * 0.54, 0.26, 0.174, 0.264, 0xc3f4f1);
      }
      const wave = w.place(crest);
      wave.material.transparent = true;
      wave.material.opacity = 0.62;
      wave.material.depthWrite = false;
    }
    if (w.region === 7) {
      const eagle = new Batch();
      eagle.rock(0, 0, 0, 0.176, 0.167, 0.427, 0x473330);
      eagle.rock(0, 0.076, 0.38, 0.135, 0.129, 0.177, 0xfff1ce);
      eagle.beam([0, 0.059, 0.495], [0, -0.015, 0.647], 0.074, 0.009, gilt);
      for (const d of sides) {
        eagle.rock(0.108 * d, 0.102, 0.411, 0.032, 0.032, 0.037, ink);
        eagle.beam([d * 0.076, 0, -0.044], [d * 0.117, -0.187, 0.028], 0.043, 0.021, gilt);
        eagle.beam([d * 0.117, -0.187, 0.028], [d * 0.12, -0.204, 0.122], 0.033, 0.007, ink);
        eagle.beam([0, 0.03, -0.248], [d * 0.116, 0.06, -0.65], 0.119, 0.074, 0xece1c4);
      }
      const body = w.place(eagle, [0, 2.24, 0.284]);
      for (const d of sides) {
        const wing = new Batch();
        for (let i = 0; i < 9; i++)
          wing.beam(
            [0, 0, 0.26 - 0.051 * i],
            [d * (1.32 - 0.041 * i), 0.16, 0.154 - 0.089 * i],
            0.131,
            0.054,
            i % 2 ? 0x433436 : 0x644237,
          );
        const feathers = w.place(wing, [0, 0, 0], body);
        w.cues.push((t) => {
          feathers.rotation.z = d * (0.23 + 0.417 * sin(2.73 * t));
        });
      }
      w.cues.push((t) => {
        body.position.y = 2.11 + 0.13 * sin(2.73 * t);
        body.rotation.x = 0.135;
        body.rotation.y = 0.56 * sin(0.83 * t);
      });
    }
  } else whiteHind(w);
}
