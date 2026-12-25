// Rooms of different places that touch, or nearly, and have no door between them: where a new way round would be cheap and make sense.
//   node tools/underloom/plan/touch.mjs [all]     `all`: also within a region
import * as m from '../../../src/prototypes/underloom/world/plan/index.ts';
import { places } from '../../../src/prototypes/underloom/world/plan/places.ts';

const R = Object.fromEntries(
    Object.entries(places.rooms).map(([k, v]) => [
      k,
      {
        at: [v.at[0] - v.size[0] / 2, v.at[1], v.at[2] - v.size[2] / 2],
        size: v.size,
      },
    ]),
  ),
  ids = Object.keys(R);
const have = new Set();
for (const r of m.regions)
  for (const d of r.doors) {
    const f = (x) => (x.includes('.') ? x : r.id + '.' + x);
    have.add([f(d.a), f(d.b)].sort().join('|'));
  }
const out = [];
for (let i = 0; i < ids.length; i++)
  for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i],
      b = ids[j];
    if (have.has([a, b].sort().join('|'))) continue;
    const g = [0, 1, 2].map((k) => Math.max(R[a].at[k], R[b].at[k]) - Math.min(R[a].at[k] + R[a].size[k], R[b].at[k] + R[b].size[k])); // >0 gap, <0 overlap
    const same = a.split('.')[0] === b.split('.')[0];
    const horiz = (k, o) => g[k] >= -0.1 && g[k] <= (same ? 1 : 9) && g[o] < -5 && g[1] < -6;
    const vert = g[1] >= -0.1 && g[1] <= (same ? 1 : 12) && g[0] < -7 && g[2] < -7;
    let how = horiz(0, 2) ? 'x' : horiz(2, 0) ? 'z' : vert ? 'y' : null;
    if (!how) continue;
    if (!same || process.argv[2] === 'all')
      out.push(
        `${a} ${how === 'y' ? (R[a].at[1] < R[b].at[1] ? 'below' : 'above') : 'beside'} ${b}  gap ${g['xyz'.indexOf(how)]} x ${Math.max(R[a].at[0], R[b].at[0])}..${Math.min(R[a].at[0] + R[a].size[0], R[b].at[0] + R[b].size[0])} z ${Math.max(R[a].at[2], R[b].at[2])}..${Math.min(R[a].at[2] + R[a].size[2], R[b].at[2] + R[b].size[2])} level y ${Math.max(R[a].at[1], R[b].at[1])}..${Math.min(R[a].at[1] + R[a].size[1], R[b].at[1] + R[b].size[1])}`,
      );
  }
console.log(out.join('\n'));
