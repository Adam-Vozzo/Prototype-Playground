// Do the boxes stand in the world without overlapping, and do doors lie on the faces they join?
import { HIGH, opposite, WIDE } from '../../../src/prototypes/underloom/world/atlas.ts';

const EPS = 0.05;
const f = (n) => String(Math.round(n * 100) / 100);
const p3 = (p) => `(${p.map(f).join(', ')})`;
export const boxOf = (plan) => {
  const [x, y, z] = plan.at,
    [w, h, d] = plan.size;
  return { min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2] };
};
const AXIS = { e: [0, 1], w: [0, -1], up: [1, 1], down: [1, -1], s: [2, 1], n: [2, -1] };

/** What is wrong with one opening on one room's box, or ''. `out`: the way you face leaving that room. */
export function sillFault(plan, at, out, wide, high) {
  const b = boxOf(plan),
    [ax, dir] = AXIS[out],
    face = dir > 0 ? b.max[ax] : b.min[ax];
  if (Math.abs(at[ax] - face) > EPS) return `is not on its ${out} face (${'xyz'[ax]} is ${f(at[ax])}, the face is at ${f(face)})`;
  const spans =
    ax === 1
      ? [
          [0, at[0] - wide / 2, at[0] + wide / 2],
          [2, at[2] - high / 2, at[2] + high / 2],
        ]
      : [
          [ax === 0 ? 2 : 0, at[ax === 0 ? 2 : 0] - wide / 2, at[ax === 0 ? 2 : 0] + wide / 2],
          [1, at[1], at[1] + high],
        ];
  for (const [k, lo, hi] of spans) if (lo < b.min[k] - EPS || hi > b.max[k] + EPS) return `sticks out of its ${out} face (${'xyz'[k]} ${f(lo)} to ${f(hi)}, the face goes ${f(b.min[k])} to ${f(b.max[k])})`;
  return '';
}

export function space(atlas) {
  const bad = [],
    placed = [];
  let homeless = 0;
  for (const r of atlas.rooms.values()) {
    if (!r.plan.at || !r.plan.size) {
      homeless++;
      continue;
    }
    placed.push({ r, b: boxOf(r.plan) });
    const { min, max } = r.region.box ?? {},
      b = boxOf(r.plan);
    if (min && [0, 1, 2].some((k) => b.min[k] < min[k] - EPS || b.max[k] > max[k] + EPS)) bad.push(`${r.id} ${p3(b.min)}..${p3(b.max)} leaves its region's box ${p3(min)}..${p3(max)}`);
  }
  for (let i = 0; i < placed.length; i++)
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i].b,
        b = placed[j].b,
        deep = [0, 1, 2].map((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]));
      if (deep.every((v) => v > EPS)) bad.push(`${placed[i].r.id} and ${placed[j].r.id} overlap by ${deep.map(f).join(' x ')} m`);
    }
  for (const d of atlas.doors.values()) {
    const A = atlas.rooms.get(d.a)?.plan,
      B = atlas.rooms.get(d.b)?.plan;
    if (!A?.at || !B?.at || !A.size || !B.size) continue;
    if (!d.at || !d.face) {
      bad.push(`door ${d.id}: its rooms have places but it has no \`at\` and \`face\``);
      continue;
    }
    const wide = d.wide ?? WIDE,
      high = d.high ?? HIGH;
    const check = (room, plan, at, out) => {
      const why = sillFault(plan, at, out, wide, high);
      if (why) bad.push(`door ${d.id}: its opening ${why} of ${room}`.replace(/ its (\w+) face(.*) of (\S+)$/, ' the $1 face of $3$2'));
    };
    check(d.a, A, d.at, d.face);
    if (d.kind === 'lift') {
      if (!d.atB || !d.faceB) bad.push(`door ${d.id}: a lift also needs \`atB\` and \`faceB\`, its stop in ${d.b}`);
      else check(d.b, B, d.atB, d.faceB);
    } else if (d.kind === 'drop' && d.atB) {
      // A long fall between places far apart: you come out of the sky, or a ceiling, over there.
      check(d.b, B, d.atB, 'up');
    } else check(d.b, B, d.at, opposite(d.face));
    if (d.face !== 'up' && d.face !== 'down' && high < 2.4) bad.push(`door ${d.id}: ${high} m high; the camera needs 2.4`);
    if (d.kind === 'drop' && d.face !== 'down' && !d.atB) {
      const fall = d.at[1] - B.at[1];
      if (fall < 2.6 && d.back === undefined) bad.push(`door ${d.id}: a drop through a wall, but its sill is only ${f(fall)} m above ${d.b}'s floor; the hero could climb back`);
    }
  }
  return { bad, homeless, placed: placed.length };
}
