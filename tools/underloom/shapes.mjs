// The rooms of a region from above, side by side and to one scale: node tools/underloom/shapes.mjs thrums --out a.png
//   thrums.stair creel.run   only these; as many as you like
//   --flags '#carder,#row'   as they are after those events
//   --px 6                   pixels for a metre (4)
// Bright is high ground, dark is low, each room by itself; black is rock. The thin frame is the room's box in the plan, the notches in it its doors.
//
// And in words, for every room: how much of its outline runs along the box, how much of the ground lies on one level, how far up and down it goes.
// It is a pair of eyes and no judge. A drawer may be a box, and a dance floor flat. What it is good for is seeing ten of the same kind in a row.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';
import * as T from 'three';

const HOME = '/src/prototypes/underloom/',
  args = {},
  names = [];
for (let i = 2; i < process.argv.length; i++) {
  const s = process.argv[i];
  if (s.startsWith('--')) args[s.slice(2)] = process.argv[++i];
  else names.push(s);
}
const vite = await createServer({
    root: join(dirname(fileURLToPath(import.meta.url)), '../..'),
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    cacheDir: join(tmpdir(), 'underloom-room'),
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  }),
  load = (p) => vite.ssrLoadModule(HOME + p),
  PX = Number(args.px ?? 4),
  V = T.Vector3,
  DOWN = new V(0, -1, 0);
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { Solids, makeChunk } = await load('game/solids.ts'),
    { solidGeometry } = await load('areas/mason.ts'),
    { paintSelvage } = await load('areas/selvage/paint.ts');
  paintSelvage();
  const wanted = [...atlas.rooms].filter(([id, room]) => room.plan.at && (names.length ? names.some((n) => id === n || id.startsWith(n + '.')) : !id.startsWith('proof.')));
  if (!wanted.length) throw new Error(`No room is called ${names.join(' or ')}. Regions: ${atlas.regions.map((r) => r.id).join(', ')}`);
  const drawn = [];
  for (const [id, room] of wanted) {
    const it = makeShape(id, args.flags?.split(',') ?? []);
    let step = await it.next();
    while (!step.done) step = await it.next();
    const s = step.value;
    if (s.bare || !s.solid) {
      console.log(`${id}: nobody has built it`);
      continue;
    }
    const solids = new Solids();
    solids.chunks.push(makeChunk(solidGeometry(s.solid)));
    const o = survey(room, Object.values(atlas.doorways(id)), solids);
    console.log(`${id.padEnd(22)} ${o.size.padEnd(12)} ${String(o.area).padStart(5)} m² of ground, ${o.box} % of the outline along the box, ${o.level} % of the ground on one level, ${o.span} m from the lowest to the highest`);
    drawn.push({ id: id.split('.')[1], ...o });
  }
  if (args.out && drawn.length) {
    writeFileSync(args.out, sheet(drawn));
    console.log('picture: ' + args.out);
  }
} finally {
  await vite.close();
}

/** Air is let in at the doors and runs through a grid of one metre. What it reaches is the room. */
function survey(room, doors, solids) {
  const [ox, oy, oz] = room.plan.at,
    [w, h, d] = room.plan.size,
    [nx, ny, nz] = [Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)), Math.max(1, Math.floor(d))],
    at = (i, j, k) => i + nx * (j + ny * k),
    mid = (i, j, k) => new V(ox - w / 2 + ((i + 0.5) * w) / nx, oy + ((j + 0.55) * h) / ny, oz - d / 2 + ((k + 0.5) * d) / nz),
    air = new Uint8Array(nx * ny * nz),
    todo = [],
    dir = new V(),
    clear = (a, b) => {
      const l = dir.subVectors(b, a).length();
      return l < 1e-3 || !solids.ray(a, dir.divideScalar(l), l);
    },
    enter = (i, j, k) => {
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz || air[at(i, j, k)]) return false;
      air[at(i, j, k)] = 1;
      todo.push([i, j, k]);
      return true;
    };
  for (const q of doors) {
    const [ix, iy, iz] = { n: [0, 0, 1], s: [0, 0, -1], e: [-1, 0, 0], w: [1, 0, 0], up: [0, -1, 0], down: [0, 1, 0] }[q.face],
      p = new V(q.at[0] + ox + ix * 1.6, q.at[1] + oy + (iy ? iy * 1.2 : 0.8), q.at[2] + oz + iz * 1.6),
      cell = (v, size, n) => Math.min(n - 1, Math.max(0, Math.floor((v / size) * n))),
      [i, j, k] = [cell(p.x - ox + w / 2, w, nx), cell(p.y - oy, h, ny), cell(p.z - oz + d / 2, d, nz)];
    // The middle of the nearest cell may be in the rock already.
    for (const [x, y, z] of [[0, 0, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
      const [I, J, K] = [i + x, j + y, k + z];
      if (I >= 0 && J >= 0 && K >= 0 && I < nx && J < ny && K < nz && clear(p, mid(I, J, K))) enter(I, J, K);
    }
  }
  while (todo.length) {
    const [i, j, k] = todo.pop(),
      a = mid(i, j, k);
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const [I, J, K] = [i + x, j + y, k + z];
      if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz || air[at(I, J, K)]) continue;
      if (clear(a, mid(I, J, K))) enter(I, J, K);
    }
  }
  // The outline, height by height as far as somebody on the ground looks: does the air end at the box, or at a shape of its own?
  let along = 0,
    ends = 0;
  for (let j = 0; j < Math.min(ny, 16); j++) {
    const row = (n, has) => {
      let [a, b] = [-1, -1];
      for (let i = 0; i < n; i++) if (has(i)) [a, b] = [a < 0 ? i : a, i];
      if (a < 0) return;
      ends += 2;
      along += (a < 2) + (b > n - 3);
    };
    for (let k = 0; k < nz; k++) row(nx, (i) => air[at(i, j, k)]);
    for (let i = 0; i < nx; i++) row(nz, (k) => air[at(i, j, k)]);
  }
  // The highest ground under open air, as from a cloud with every roof taken off.
  const [W, H] = [Math.round(w * PX), Math.round(d * PX)],
    ground = new Float32Array(W * H).fill(NaN),
    levels = new Map(),
    p = new V();
  let all = 0,
    [lo, hi] = [Infinity, -Infinity];
  for (let v = 0; v < H; v++)
    for (let u = 0; u < W; u++) {
      const [x, z] = [(u + 0.5) / PX, (v + 0.5) / PX],
        i = Math.min(nx - 1, Math.floor((x / w) * nx)),
        k = Math.min(nz - 1, Math.floor((z / d) * nz));
      // From the air of its own square, or where that is rock, from the next one's.
      const from = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, k + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < nx && b < nz);
      let g = null;
      for (let j = ny - 1; j >= 0 && !g; j--)
        for (const [a, b] of from) {
          if (!air[at(a, j, b)]) continue;
          const c = mid(a, j, b);
          if (!clear(c, p.set(ox - w / 2 + x, c.y, oz - d / 2 + z))) continue;
          g = solids.ray(p, DOWN, h + 2);
          break;
        }
      if (!g) continue;
      const y = g.point.y - oy,
        name = Math.round(y);
      ground[v * W + u] = y;
      levels.set(name, (levels.get(name) ?? 0) + 1);
      all++;
      [lo, hi] = [Math.min(lo, y), Math.max(hi, y)];
    }
  return {
    size: `${w} x ${h} x ${d}`,
    W,
    H,
    ground,
    lo,
    hi,
    doors: doors.map((q) => ({ face: q.face, u: (q.at[0] + w / 2) * PX, v: (q.at[2] + d / 2) * PX, wide: q.wide * PX, high: q.high * PX })),
    area: Math.round(all / PX / PX),
    box: Math.round((along / Math.max(1, ends)) * 100),
    level: Math.round((Math.max(0, ...levels.values()) / Math.max(1, all)) * 100),
    span: all ? (hi - lo).toFixed(1) : 0,
  };
}

function sheet(list) {
  const GAP = 14,
    WIDE = Math.max(1500, ...list.map((o) => o.W + GAP * 2)),
    spots = [];
  let [x, y, row] = [GAP, GAP, 0];
  for (const o of [...list].sort((a, b) => b.H - a.H)) {
    const w = Math.max(o.W, o.id.length * 8);
    if (x + w + GAP > WIDE) [x, y, row] = [GAP, y + row + GAP * 2, 0];
    spots.push([o, x, y]);
    x += w + GAP;
    row = Math.max(row, o.H + 14);
  }
  const TALL = y + row + GAP,
    rgb = new Uint8Array(WIDE * TALL * 3).fill(18),
    dot = (u, v, c) => {
      [u, v] = [Math.round(u), Math.round(v)];
      if (u >= 0 && v >= 0 && u < WIDE && v < TALL) rgb.set(c, (v * WIDE + u) * 3);
    };
  for (const [o, X, Y] of spots) {
    for (let v = 0; v < o.H; v++)
      for (let u = 0; u < o.W; u++) {
        const g = o.ground[v * o.W + u];
        if (Number.isNaN(g)) continue;
        // Light from the north-west makes steps and slopes show, wherever they are.
        const k = o.hi - o.lo > 0.5 ? (g - o.lo) / (o.hi - o.lo) : 0,
          n = o.ground[Math.max(0, v - 1) * o.W + Math.max(0, u - 1)],
          lit = Number.isNaN(n) ? 0.6 : 1 + Math.max(-0.4, Math.min(0.4, (g - n) * 0.5));
        dot(X + u, Y + v, [70 + 160 * k, 96 + 116 * k, 112 + 40 * k].map((c) => Math.max(0, Math.min(255, c * lit))));
      }
    for (let u = -1; u <= o.W; u++) for (const v of [-1, o.H]) dot(X + u, Y + v, [70, 66, 60]);
    for (let v = -1; v <= o.H; v++) for (const u of [-1, o.W]) dot(X + u, Y + v, [70, 66, 60]);
    for (const q of o.doors)
      for (let t = -q.wide / 2; t <= q.wide / 2; t++) {
        const c = [236, 150, 70];
        if (q.face === 'up' || q.face === 'down') for (const e of [-1, 1]) dot(X + q.u + t, Y + q.v + (e * q.high) / 2, c);
        else for (const e of [-1, 0, 1]) q.face === 'n' || q.face === 's' ? dot(X + q.u + t, Y + (q.face === 'n' ? -1 : o.H) + e, c) : dot(X + (q.face === 'w' ? -1 : o.W) + e, Y + q.v + t, c);
      }
    write(o.id, X, Y + o.H + 5, dot);
  }
  return png(rgb, WIDE, TALL);
}
/** Letters of three by five, drawn double. */
function write(text, x, y, dot) {
  const ABC = { a: 0x2bed, b: 0x6bae, c: 0x3923, d: 0x6b6e, e: 0x79a7, f: 0x79a4, g: 0x396b, h: 0x5bed, i: 0x7497, j: 0x126a, k: 0x5bad, l: 0x4927, m: 0x5fed, n: 0x6b6d, o: 0x2b6a, p: 0x6ba4, q: 0x2b7b, r: 0x6bad, s: 0x388e, t: 0x7492, u: 0x5b6f, v: 0x5b6a, w: 0x5bfd, x: 0x5aad, y: 0x5a92, z: 0x72a7, '-': 0x01c0 };
  [...text.toLowerCase()].forEach((c, i) => {
    for (let b = 0; b < 15; b++) if (((ABC[c] ?? 0) >> (14 - b)) & 1) for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x + i * 8 + (b % 3) * 2 + p, y + Math.floor(b / 3) * 2 + q, [226, 214, 188]);
  });
}
function png(rgb, w, h) {
  const raw = Buffer.alloc(h * (w * 3 + 1)),
    chunk = (type, data) => {
      const head = Buffer.alloc(8),
        tail = Buffer.alloc(4);
      head.writeUInt32BE(data.length, 0);
      head.write(type, 4, 'latin1');
      tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
      return Buffer.concat([head, data, tail]);
    },
    size = Buffer.alloc(13);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  size.writeUInt32BE(w, 0);
  size.writeUInt32BE(h, 4);
  size.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', size), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
