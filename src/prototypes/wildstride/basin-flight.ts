import * as T from 'three';
import { rng } from './geography';
import { seasonLength, type Weather } from './seasons';

// Ravens follow the ravine and wheel back to their roosts independently
// of the player. Every wing has a shoulder, wrist and tapering flight feathers.
export function ravens(seed: number) {
  const roll = rng(seed ^ 0x2181);
  const flock = Array.from({ length: 24 }, (_, i) => ({
    phase: roll() * 6.28,
    pace: 6 + roll() * 2,
    offset: (i % 6) * 0.031 + roll() * 0.066,
    height: roll() * 3,
    gap: roll() * 3,
    centre: [
      [-3, 77],
      [-21, 27],
      [26, -17],
      [-48, 9],
    ][Math.floor(i / 6)],
  }));
  const skein = 9;
  const geo = new T.BufferGeometry();
  const pts = new T.Float32BufferAttribute(new Float32Array((flock.length + skein) * 8 * 9), 3);
  pts.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pts);
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x242633 });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.name = 'Ravens on the thermals';
  const { sin, cos } = Math;
  function update(t: number, reduced: boolean, weather?: Weather) {
    let i = 0;
    const time = t * (reduced ? 0.35 : 1);
    // Travelling geese use the gap between the two passes. The direction
    // reverses in spring. Only the local ravens remain over the winter.
    const fly = weather && (weather.season === 'autumn' || weather.season === 'spring');
    const age = (weather?.progress ?? 0) * seasonLength;
    const passage = Math.floor(age / 85);
    const south = weather?.season === 'autumn' ? 1 : -1;
    const path = ((age % 85) / 85 - 0.5) * 610 * south;
    const ahead = -south * 0.038 + 0.023 * sin(age * 0.118);
    const count = flock.length + (fly && Math.abs(path) < 265 ? skein : 0);
    for (let j = 0; j < count; j++) {
      const visitor = j >= flock.length;
      const b = flock[j % flock.length];
      const arc = time * 0.163 + b.offset + 1.6 * Math.floor(j / 6) - 1.67;
      const a = visitor ? (-south * Math.PI) / 2 + ahead : arc;
      const radius = 23 + b.gap;
      const rank = Math.ceil((j - flock.length) / 2);
      const x = visitor
          ? 32 * sin(passage * 2.17) + (j % 2 ? 1 : -1) * rank * 2.7 + 1.92 * sin(age * 0.13 + b.offset)
          : b.centre[0] + sin(arc) * radius,
        z = visitor ? path - south * (rank * 2.1 + b.gap * 0.4) : b.centre[1] + cos(arc) * radius * 0.57;
      const y = visitor
        ? 16.4 + 0.54 * rank + 0.87 * sin(age * 0.33 + b.offset) + 15 * T.MathUtils.smoothstep(-z, 15, 90)
        : 13.2 + b.height + 1.67 * cos(arc * 3.2 + b.phase) + 0.48 * sin(time * 0.56);
      const upstroke = sin(time * b.pace + b.phase);
      const effort = reduced ? 0.15 : T.MathUtils.smoothstep(sin(time * 1.18 + b.phase), -0.6, 0.33);
      const angle = 0.17 + 0.69 * upstroke * effort;
      const tip = angle + 0.41 * cos(time * b.pace + b.phase) * effort;
      const scale = visitor ? 1.68 : 1;
      const bank = visitor ? 0.062 : 0.26;
      const add = (u: number, v: number, w: number) =>
        pts.setXYZ(
          i++,
          x + scale * (u * cos(a) + w * sin(a)),
          y + scale * (v - bank * w),
          z - scale * (u * sin(a) - w * cos(a)),
        );
      for (const s of [-1, 1]) {
        const centre = () => add(visitor ? 0.396 : 0.24, 0, 0),
          tail = () => add(-0.32, 0.03, s * 0.064);
        const shoulder = () => add(0.026, 0.01, s * 0.063);
        const wrist = () => add(0.12, sin(angle) * 0.37, s * 0.37 * cos(angle));
        const feathers = () => add(-0.09, sin(angle) * 0.31, s * 0.32 * cos(angle));
        const point = () =>
          add(-0.139, sin(angle) * 0.37 + sin(tip) * 0.32, s * (0.37 * cos(angle) + 0.32 * cos(tip)));
        centre();
        tail();
        shoulder();
        centre();
        wrist();
        feathers();
        centre();
        feathers();
        tail();
        wrist();
        point();
        feathers();
      }
    }
    geo.setDrawRange(0, i);
    pts.needsUpdate = true;
  }
  return { mesh, update };
}
