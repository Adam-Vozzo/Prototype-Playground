export type Biome = 'vale' | 'frost' | 'fen' | 'crag';
export const radius = 152;
export const daySeconds = 1020;
export const across = (radius * 2) / 4;
const { sin, cos, max, min } = Math;
// The climate follows the saddle behind the bell and the two watersheds.
// Interpolate the drainage profiles once. Navigation queries these several
// thousand times a route. Ignore visual flecks for the actual gear check.
function profile(points: [number, number][], phase: number) {
  const step = 4,
    span = 192,
    table = new Float32Array(span * step * 2 + 1);
  for (let i = 0, j = 1; i < table.length; i++) {
    const x = i / step - span;
    while (j < points.length - 1 && x > points[j][0]) j++;
    const [a, l] = points[j - 1],
      [b, r] = points[j];
    const f = max(0, min(1, (x - a) / (b - a)));
    const edge = l + (r - l) * f * f * (3 - 2 * f);
    table[i] =
      edge + 1.48 * sin(x * 0.31 + phase) + 0.69 * sin(x * 0.57 + phase * 3) + 0.34 * sin(x * 0.92 + phase * 0.5);
  }
  return (x: number) => {
    const u = max(0, min(table.length - 1.001, (x + span) * step)),
      i = Math.floor(u);
    return table[i] + (table[i + 1] - table[i]) * (u - i);
  };
}
export const snowEdge = profile(
  [
    [-192, -78],
    [-124, -71],
    [-99, -42],
    [-83, -48],
    [-66, -34],
    [-43, -57],
    [-32, -62],
    [-18, -81],
    [3, -60],
    [14, -62],
    [26, -54],
    [37, -63],
    [62, -83],
    [80, -72],
    [94, -81],
    [119, -54],
    [192, -39],
  ],
  1.1,
);
export const bogEdge = profile(
  [
    [-192, -106],
    [-77, -93],
    [-51, -72],
    [-34, -66],
    [-15, -53],
    [2, -60],
    [19, -57],
    [33, -51],
    [51, -72],
    [69, -65],
    [89, -54],
    [105, -69],
    [122, -55],
    [133, -28],
    [148, 9],
    [192, 17],
  ],
  3.7,
);
export const cliffEdge = profile(
  [
    [-192, 124],
    [-79, 89],
    [-51, 58],
    [-37, 67],
    [-19, 79],
    [0, 61],
    [17, 55],
    [31, 65],
    [46, 81],
    [67, 62],
    [80, 56],
    [92, 68],
    [111, 58],
    [126, 64],
    [151, 28],
    [192, 15],
  ],
  0.51,
);
export function riverZ(x: number) {
  const t = max(0, Math.abs(x) - 43);
  return 12 + ramp(t, 28) * (10.8 * sin(t * 0.054) + 3.1 * sin(0.133 * t)) * (x < 0 ? -1 : 1);
}
export function biome(x: number, z: number): Biome {
  if (z < snowEdge(x)) return 'frost';
  if (x < bogEdge(z)) return 'fen';
  if (x > cliffEdge(z)) return 'crag';
  return 'vale';
}
const ramp = (x: number, n: number) => {
  const k = min(1, max(0, x / n));
  return k * k * (3 - 2 * k);
};
// The edge of each habitat extends both sides of the first hazardous
// ground. A single patch field is shared by the relief, turf and flora.
export function habitat(x: number, z: number) {
  const drift =
    3.3 * sin(x * 0.21 + z * 0.09) * cos(z * 0.25 - x * 0.07) +
    1.72 * sin(z * 0.44 + x * 0.34) +
    0.8 * cos(x * 0.87 - z * 0.53);
  const ice = ramp(snowEdge(x) - z + 13 + drift, 25);
  const bog = ramp(bogEdge(z) - x + 14 - drift, 29) * (1 - ice);
  const red = ramp(x - cliffEdge(z) + 16 + drift, 31) * (1 - ice);
  return { ice, bog, red };
}
// These are safe approaches. You can see the landmark, forage and
// turn around here before the gear requirement on the deep terrain.
export function foothills(x: number, z: number): Biome {
  const cold = z - snowEdge(x),
    mud = x - bogEdge(z),
    rock = cliffEdge(z) - x;
  const near = min(cold, mud, rock);
  return near > 10 ? 'vale' : near === cold ? 'frost' : near === mud ? 'fen' : 'crag';
}
export function height(x: number, z: number) {
  const north = ramp(snowEdge(x) - z + 9, 61),
    east = ramp(x - cliffEdge(z) + 6, 54) * (1 - north);
  const west = ramp(bogEdge(z) - x + 5, 28) * (1 - north);
  const waves =
    0.74 * sin(0.087 * x + 0.106 * z) + 0.64 * cos(0.125 * x - 0.053 * z) + 0.21 * sin(x * 0.3) * cos(z * 0.22);
  const hillside =
    waves * (1 - 0.76 * west) +
    north * (14 + 3.6 * sin(x * 0.12 + z * 0.05) + 2 * cos(z * 0.16) + 2.5 * cos(x * 0.039 + z * 0.13)) +
    east * (9 + 2.1 * sin(x * 0.18) + 1.6 * sin(z * 0.22)) -
    west * 1.54 +
    3.8 * ramp(z - 35, 58);
  // The wheel race is cut through the floor of the valley. Keep the lips
  // and both landings level while blending back into the seeded hills.
  const dz = Math.abs(z - riverZ(x));
  const terrace = (1 - ramp(Math.abs(x) - 47, 18)) * (1 - ramp(Math.abs(z - 20) - 25, 18));
  const bank = hillside + (1.5 - hillside) * terrace;
  const channel = -6 + (bank + 6) * ramp(dz - 6, 3);
  const rampY = -4.35 + 0.45 * max(0, dz - 7);
  return channel + (min(channel, rampY) - channel) * (1 - ramp(Math.abs(x + 32) - 3, 3));
}

export function ground(x: number, z: number) {
  if (Math.abs(x + 32) < 1.73 && z >= -8 && z <= 32)
    return min(1.53, -3.99 + 0.425 * max(0, Math.abs(z - 12) - 7));
  if (z >= 3 && z <= 21 && (Math.abs(x - 2) < 1.5 || Math.abs(x - 32) < 2)) return 1.5;
  return height(x, z);
}

export function rng(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
