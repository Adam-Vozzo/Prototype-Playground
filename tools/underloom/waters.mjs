#!/usr/bin/env node
/** Compare both mouths of each crossing in world metres. --all includes dry crossings.
 * A candidate, not a failure. Check shutters, pressure pockets and falls in the game. */
import { createServer } from 'vite';
import { root } from './browser.mjs';

const v = await createServer({ root, configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const load = (name) => v.ssrLoadModule('/src/prototypes/underloom/world/' + name + '.ts');
  const { makeShape, atlas } = await load('shapes');
  const { LEVEL } = await load('regions/treadles/bed');
  const { RIGHT } = await load('regions/treadles/deep');
  const { STOPS } = await load('regions/treadles/well');
  const { FLOOD } = await load('regions/selvage/changes');
  const states = [];
  for (const tr of ['', 'left', 'right', 'left right', 'left right treadler', 'left right treadler drained'])
    for (const dy of ['', 'pumps', 'dyer', 'pumps dyer'])
      states.push([tr, dy].join(' ').split(' ').filter(Boolean).map((f) => '#' + f));

  // Reuse each shape as long as every question its builder asked still has the same answer.
  const rooms = new Map();
  for (const [id, { plan }] of atlas.rooms) {
    if (!plan.at || id.startsWith('proof.')) continue;
    const cache = [], results = [];
    for (const flags of states) {
      const has = (f) => flags.includes(f);
      let shape = cache.find(({ asked }) => Object.entries(asked).every(([f, b]) => has(f) === b));
      if (!shape) {
        const it = makeShape(id, flags, true);
        let step = await it.next();
        while (!step.done) step = await it.next();
        const { broken, asked, zones, waters } = step.value;
        if (broken) throw Error(id + ': ' + broken);
        const pools = zones.filter((q) => q.kind === 'water' && q.on !== false);
        shape = { asked, pools, waters };
        cache.push(shape);
      }
      const pools = [...shape.pools];
      const [X, Y, Z] = plan.at, [w, , d] = plan.size;
      const add = (y, a = -w / 2, b = -d / 2, c = w / 2, e = d / 2, bottom = 0) => {
        if (y > bottom) pools.push({ min: [X + a, Y + bottom, Z + b], max: [X + c, Y + y, Z + e] });
      };
      // Standing sheets without a swim volume. A flood's surface alone mustn't fill a bell beneath it.
      for (const [x, y, z, width, depth, height, , look] of shape.waters)
        if (look?.shallow) add(y, x - width / 2, z - depth / 2, x + width / 2, z + depth / 2, y - Math.min(height, 0.01));
      // Live pools in treadles/things.ts and selvage/changes.live.ts. Windlass lists all
      // possible stops together. Its lower shutters command the empty stop on approach.
      if (id === 'treadles.windlass') for (const h of STOPS) add(h);
      if (id === 'treadles.divingbell') add(LEVEL.divingbell[+has('#treadler')]);
      if (id === 'treadles.right' && !has('#right')) {
        add(RIGHT.inside[0], -w / 2, -d / 2, w / 2, 10);
        add(RIGHT.inside[0], -18, 10, w / 2, d / 2);
      }
      if (id === 'selvage.town' && has('#treadler') && !has('#drained'))
        for (const [z, r, l] of [[-20, 22, 20], [0, 22, 20], [20, 20, 20], [36, 13, 12], [-36, 13, 12]]) add(FLOOD, -r, z - l / 2, r, z + l / 2);
      results.push(pools);
    }
    rooms.set(id, results);
  }

  // The inner wall is usually 0.6 m in. Test the full width, including over a floor hatch.
  function mouth(door, id) {
    const { at, face } = atlas.sill(door, id);
    const { wide, high } = atlas.doorways(id)[door.id];
    const bounds = {
      n: [-wide / 2, 0, 0, wide / 2, high, 1], s: [-wide / 2, 0, -1, wide / 2, high, 0],
      e: [-1, 0, -wide / 2, 0, high, wide / 2], w: [0, 0, -wide / 2, 1, high, wide / 2],
      up: [-wide / 2, -1, -high / 2, wide / 2, 0, high / 2], down: [-wide / 2, 0, -high / 2, wide / 2, 1, high / 2],
    }[face];
    const touches = ({ min, max }) => at.every((v, i) => min[i] < v + bounds[i + 3] - 1e-5 && max[i] > v + bounds[i] + 1e-5);
    return rooms.get(id).map((pools) => [...new Set(pools.filter(touches).map((p) => +p.max[1].toFixed(3)))].sort((a, b) => a - b).join('/') || 'dry');
  }
  let tested = 0, wet = 0;
  for (const door of atlas.doors.values()) {
    const { id, a, b, at, atB, kind } = door;
    if (!at || !rooms.has(a) || !rooms.has(b)) continue;
    tested++;
    const A = mouth(door, a), B = mouth(door, b);
    const pairs = new Map();
    states.forEach((flags, i) => {
      const pair = A[i] + ' | ' + B[i];
      if (!pairs.has(pair)) pairs.set(pair, flags.join(' ') || 'start');
    });
    if (A.some((h, i) => h !== 'dry' || B[i] !== 'dry')) wet++;
    else if (!process.argv.includes('--all')) continue;
    console.log(id, kind, a, b, 'sill', at[1], atB ? '/ ' + atB[1] : '', [...pairs].map(([p, example]) => p + ' (' + example + ')').join(', '));
  }
  console.log(rooms.size, 'rooms,', tested, 'crossings,', states.length, 'flag sets,', wet, 'wet crossings. One example per distinct pair.');
} finally {
  await v.close();
}
