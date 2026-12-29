// How the open rooms look from elsewhere: node tools/underloom/anatomy/far.mjs [region[.room] ...]
// Also finds the walls, lids and floors that such a room has only an inside of, and gives them an outside, which stays on when one looks at the real room from without.
// And writes down which closed rooms look out (r.outlook()), so that nothing from outside is put in them.
// Builds every room without walls as the game does, throws away what is small, thin paint or part of the loom's frame, pulls the corners of the rest together until few enough triangles are
// left, and writes them to src/prototypes/underloom/world/vistas/stand.ts, from where world/vistas/regions.ts draws them. Run it again when a room's big shapes have changed: what one sees
// from the next hill is then what is there. With names, only those rooms are made anew. Rooms nobody has built yet are left out.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { heaps } from '../heaps.mjs';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { thin } from './thin.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  OUT = join(ROOT, 'src/prototypes/underloom/world/vistas/stand.ts'),
  names = process.argv.slice(2),
  most = { 'selvage.town': 4200, 'drifts.field': 1100, 'selvage.mooring': 2600, 'selvage.undercroft': 1800, 'selvage.berth': 1400, 'reed.rowend': 1100, 'thrums.tollroad': 1700, 'thrums.fringe': 1200, 'thrums.westfray': 1500, 'creel.lowracks': 1400, 'creel.highracks': 1200, 'creel.windgap': 1200, 'creel.washing': 1200, 'creel.threadbridge': 1200, 'harness.crownstair': 1500, 'crown.roost': 1200 },
  // Rooms one knows by heart and looks down at from a height: a model of the place, with its windows, doors, flags and washing. How many triangles it may have.
  well = { 'selvage.town': 13000 },
  // Paint of the rooms, and the sheet of the far world nearest to it; '' for what isn't seen from there.
  as = {
    stone: 'rubble', slab: 'setts', rope: 'twist', cloth: 'weave', grass: 'turf', 'sv-town': 'plaster', 'sv-wound': 'tally', 'sv-setts': 'setts', 'sv-cut': 'window', glasslit: 'window', lace: '', crate: 'plank', net: '', numeral: '', threads: '', skein: 'thrum', tuft: 'thrum', frayed: '',
    rime: 'brick', trodden: 'lint', lap: 'lint', wool: 'lint', wisps: '', coat: '', frostpane: '', daypane: '', wire: '', brass: 'clay', racked: 'dustboard', rack: 'dustboard', roving: 'limewood', beech: 'limewood', wound: 'tally', capskin: 'clay', buttonhorn: 'plaster', gill: '', silk: 'weave', suncoin: '',
    bellmetal: 'verdigris', hush: '', 'plain': 'plain',
  };
// The town's two sheets of pictures (areas/selvage/paint.ts), by picture: the sheet of the far world and the colour it is from a hundred metres. '' for what is lost by then.
const pictures = {
  lit: ['window', 'lit'], home: ['window', 'lit'], reader: ['window', 'lit'], shop: ['window', 'lit'], dark: ['window', 0x6f7a78], button: ['clay', 0xc9a878], shutter: ['plank', 0x7c8a78], crate: ['plank', 0xa08058], lens: ['plaster', 0xc8d0c0],
  thimble: ['verdigris', 0xd2e8a0], door: ['plank', 0x7a5638], doorlit: ['plank', 0xa87440], doorround: ['plank', 0x7a5638], bell: ['weave', 0x6d5a40], eye: ['weave', 0x54644e], nib: ['weave', 0x8a5038], comb: ['weave', 0x5e5444], shelf: ['spools', 0x8a7058],
  rugred: ['weave', 0x7e3428], ruggreen: ['weave', 0x47705a], mkettle: ['plaster', 0xc8a684], mflowers: ['plaster', 0xc8a684], mneedle: ['plaster', 0xc8b494], town: ['plank', 0x66503a], stove: ['plank', 0x7a4634], lenses: ['plank', 0x466050], three: ['plank', 0x6c583a], gate: ['plank', 0x565060], shaft: ['plank', 0x40523c],
  shirt: ['weave', 0xd8ccb0], rustshirt: ['weave', 0x96543c], sheet: ['weave', 0xd8ccb0], greensheet: ['weave', 0x68765e], socks: ['weave', 0xa87860], combis: ['weave', 0xc8a890], bunting: ['weave', 0xb0683c], towel: ['weave', 0xb0a080], apron: ['weave', 0x804a36],
};
// What a region's rooms are covered with: sides, lid, floor from below; more than one colour goes by bays.
const skin = {
  selvage: [['plank', 0x9c8263], ['plank', 0xa88f70], ['underboards', 0xa08a70]],
  thrums: [['thrum', 0x86985e, 0x74904e, 0x9a8a5c], ['turf', 0x9ab05c], ['thrum', 0x5f7048]],
  drifts: [['brick', 0xb9917a], ['lint', 0xeae4dc], ['brick', 0x8a6f62]],
  creel: [['spools', 0xffffff], ['plank', 0xd8b492], ['underboards', 0x86685e]],
  dye: [['brick', 0xa9806c], ['shingle', 0x9a7466], ['brick', 0x6a5654]],
  moth: [['damask', 0xb9bdb6, 0xcdb6a0, 0xa9b0ba], ['turf', 0x93a85c], ['damask', 0x7c8076]],
  harness: [['boneplaster', 0xe2d6bc], ['greyfelt', 0xb3ab9a], ['greyfelt', 0x8d8678]],
  treadles: [['wetwood', 0x857f6c], ['wetwood', 0x968f78], ['wetwood', 0x5d5a4c]],
  cards: [['dustboard', 0xcdb488], ['shingle', 0x8c7f72], ['dustboard', 0x9a8662]],
  crown: [['plank', 0x9a968a], ['shingle', 0x9aa3a6], ['underboards', 0x8d8c80]],
  roll: [['plank', 0x9c7a5e], ['plank', 0xa8866a], ['plank', 0x7c5f4a]],
  reed: [['girder', 0xb0b4b4], ['girder', 0xc0c4c4], ['girder', 0x8c9090]],
};
/** Panels, 4 m square, wherever one would look at the back of a wall from outside its room. */
function skins(room, meshes, sheetNames) {
  const list = meshes.filter((m) => !m.double && as[m.tex] !== ''),
    pos = new Float32Array(list.reduce((a, m) => a + m.pos.length, 0)),
    index = [];
  let n = 0;
  for (const m of list) {
    pos.set(m.pos, n);
    for (const i of m.index) index.push(i + n / 3);
    n += m.pos.length;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(index);
  const bvh = new MeshBVH(g),
    ray = new T.Ray(),
    mid = room.plan.at,
    size = room.plan.size,
    lo = [mid[0] - size[0] / 2, mid[1], mid[2] - size[2] / 2],
    hi = [mid[0] + size[0] / 2, mid[1] + size[1], mid[2] + size[2] / 2],
    out = [];
  for (const ax of [0, 1, 2])
    for (const s of [-1, 1]) {
      const [u, v] = [0, 1, 2].filter((i) => i !== ax),
        nu = Math.max(1, Math.round((hi[u] - lo[u]) / 4)),
        nv = Math.max(1, Math.round((hi[v] - lo[v]) / 4)),
        du = (hi[u] - lo[u]) / nu,
        dv = (hi[v] - lo[v]) / nv,
        from = (s < 0 ? lo : hi)[ax] + s * 0.6,
        [tex, ...tints] = skin[room.region.id][ax === 1 ? (s > 0 ? 1 : 2) : 0];
      for (let j = 0; j < nv; j++) {
        let run = null;
        const end = () => {
          if (run) out.push(run);
          run = null;
        };
        for (let i = 0; i < nu; i++) {
          // Three looks at each panel: two of them have to meet a back.
          const backs = [];
          for (const [a, b] of [[0.5, 0.5], [0.2, 0.75], [0.8, 0.3]]) {
            const o = [0, 0, 0];
            o[ax] = from;
            o[u] = lo[u] + (i + a) * du;
            o[v] = lo[v] + (j + b) * dv;
            ray.origin.fromArray(o);
            ray.direction.set(0, 0, 0).setComponent(ax, -s);
            const hit = bvh.raycastFirst(ray, T.DoubleSide, 0, 9);
            if (hit && hit.face.normal.getComponent(ax) * s < -0.4) backs.push(hit.distance);
          }
          const bay = Math.floor((i * du) / 11.9) * 7 + Math.floor((j * dv) / 7.9) * 3 + ax * 2 + s,
            // Thread is the colour of the thread that is kept there (world/regions/creel/kept.ts), by bays.
            q = [0, 0, 0],
            tint = tex === 'spools' ? ((q[ax] = from), (q[u] = lo[u] + (Math.floor((i * du) / 7.9) + 0.5) * 8), (q[v] = lo[v] + (Math.floor((j * dv) / 7.9) + 0.5) * 8), kept(...q)) : tints[((bay % tints.length) + tints.length) % tints.length],
            deep = backs.length > 1 ? Math.min(...backs) - 0.12 : null;
          if (deep === null) {
            end();
            continue;
          }
          if (run && (run.tint !== tint || Math.abs(run.deep - deep) > 0.25)) end();
          run ??= { ax, s, u, v, u0: lo[u] + i * du, v0: lo[v] + j * dv, v1: lo[v] + (j + 1) * dv, deep, tint, tex: sheetNames.indexOf(tex) };
          run.u1 = lo[u] + (i + 1) * du;
          run.at = from - s * run.deep;
        }
        end();
      }
    }
  return out;
}
const vite = await createServer({
  root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-pink'), optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule('/src/prototypes/underloom/' + p);
const { kept } = await load('world/regions/creel/kept.ts');
const { cell, cut } = await load('areas/selvage/paint.ts');
const frames = { 'sv-town': [], 'sv-cut': [] };
for (const name of Object.keys(pictures))
  for (const [tex, find] of [['sv-town', cell], ['sv-cut', cut]]) {
    try {
      const uv = find(name);
      frames[tex].push({ name, lo: uv[0], hi: uv[2] });
    } catch {
      // It is on the other sheet.
    }
  }
/**
 * A model of a room: what is longer than a door is high, its flat parts made of as few triangles as they need (thin.mjs), each in the middle of the colours it had. Windows stand a hand off their
 * wall and small flags are a size larger, or neither could be seen from where one looks.
 */
// From above a town is its roofs, and through a hundred metres of evening theirs all come out one brown. So here they are what one remembers of them: green ones, violet ones, slate, and the few that are rust. The thimble keeps its own.
const slates = (rgb, house) => {
  const [r, g, b] = rgb;
  return new T.Color(g >= r || g >= b * 1.25 && g > r * 0.8 ? 0x4f8c74 : b < g ? 0xb8502f : house % 3 ? 0x6f589c : 0x4c86bc).toArray();
};
function model(meshes, sheetNames, keep, limit) {
  const at = [],
    tris = [],
    key = new Map();
  meshes.forEach((m, n) => {
    const paint = as[m.tex] ?? (sheetNames.includes(m.tex) ? m.tex : m.tex === 'sv-wash' ? 'plaster' : 'plain'),
      sheet = frames[m.tex];
    if (!paint) return;
    for (let i = 0; i < m.index.length; i += 3) {
      const c = [0, 1, 2].map((k) => m.index[i + k]),
        p = c.map((j) => [m.pos[j * 3], m.pos[j * 3 + 1], m.pos[j * 3 + 2]]);
      if (!keep(p, m.tex)) continue;
      let tex = paint,
        rgb = [0, 1, 2].map((k) => c.reduce((a, j) => a + m.rgb[j * 3 + k], 0) / 3),
        look = `${n}`,
        lit = false;
      if (sheet) {
        const [u, v] = [0, 1].map((k) => c.reduce((a, j) => a + m.uv[j * 2 + k], 0) / 3),
          f = sheet.find((q) => u > q.lo[0] && u < q.hi[0] && v > q.lo[1] && v < q.hi[1]);
        if (!f) continue;
        const [t, tint] = pictures[f.name];
        [tex, look, lit] = [t, `${n} ${f.name}`, tint === 'lit'];
        if (!lit) rgb = new T.Color(tint).toArray().map((k, j) => k * Math.min(1, rgb[j]));
      }
      const v = p.map((q) => {
        const k = `${look}:${q.map((x) => Math.round(x * 50))}`;
        let j = key.get(k);
        if (j === undefined) key.set(k, (j = at.push(q) - 1));
        return j;
      });
      tris.push({ v, tex, rgb: lit ? [1, 0.8, 0.5] : rgb, double: m.double, look, lit });
    }
  });
  const up = at.map((_, i) => i),
    root = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    };
  for (const t of tris) for (const i of t.v) up[root(i)] = root(t.v[0]);
  const pieces = new Map();
  for (const t of tris) (pieces.get(root(t.v[0])) ?? pieces.set(root(t.v[0]), []).get(root(t.v[0]))).push(t);
  const big = [];
  let house = 0;
  for (const list of pieces.values()) {
    house++;
    for (const t of list)
      if ((t.tex === 'shingle' || t.tex === 'verdigris') && !t.look.endsWith('thimble')) t.rgb = slates(t.rgb, house);
      // The streets and the square are the light between them.
      else if (t.tex === 'setts') t.rgb = t.rgb.map((v, k) => v * 0.4 + [0.8, 0.52, 0.34][k] * 0.6);
    const own = [...new Set(list.flatMap((t) => t.v))],
      lo = [0, 1, 2].map((k) => Math.min(...own.map((i) => at[i][k]))),
      hi = [0, 1, 2].map((k) => Math.max(...own.map((i) => at[i][k]))),
      [long, wide] = hi.map((v, k) => v - lo[k]).sort((a, b) => b - a),
      red = list[0].double && list[0].rgb[0] > 3 * Math.max(list[0].rgb[1], list[0].rgb[2]);
    if (red && long > 0.4 && long < 1.4) {
      for (const i of own) at[i] = at[i].map((v, k) => (k === 1 ? hi[1] + (v - hi[1]) * 1.7 : (lo[k] + hi[k]) / 2 + (v - (lo[k] + hi[k]) / 2) * 1.7));
    } else if (list[0].tex === 'window' ? long < 0.6 : long < 1.1 || wide < 0.13) continue;
    if (list[0].tex === 'window') {
      const [a, b, c] = list[0].v.map((i) => new T.Vector3(...at[i])),
        n = b.sub(a).cross(c.sub(a)).normalize().toArray();
      for (const i of own) at[i] = at[i].map((v, k) => v + n[k] * 0.07);
    }
    big.push(...list);
  }
  const out = thin(big, at, limit);
  // One colour to a flat part: which of its many small ones was left over is chance.
  const parts = new Map();
  for (const t of big) {
    const q = parts.get(t.part) ?? parts.set(t.part, [0, 0, 0, 0]).get(t.part);
    t.rgb.forEach((v, k) => (q[k] += v * t.area));
    q[3] += t.area;
  }
  for (const t of out) {
    const q = parts.get(t.part);
    if (!t.lit) t.rgb = [0, 1, 2].map((k) => Math.min(0.94, q[k] / q[3]));
    t.tex = sheetNames.indexOf(t.tex);
  }
  // Cloth has two sides.
  return { at, out: out.flatMap((t) => (t.double ? [t, { ...t, v: [...t.v].reverse() }] : [t])) };
}

// The nearest button and the reel gate are only thirty metres apart.
// Keep the small pieces you recognise from the other end. Positions
// are relative to the room, taken at the centre of each connected piece.
/** Where the turret stands on the Toll Road, along and across it. */
const TURRET = [37.5, 6];
function landmark(id, [x, y, z], tex) {
  if (id === 'creel.threadbridge') {
    const gate = Math.abs(x - 9.5) < 0.3 && y > 44 && Math.abs(z) < 9;
    const drum = x > 17 && x < 19 && y > 42.9 && z > 2 && z < 7;
    const bunting = (tex === 'weave' || tex === 'twist') && x < 9.5 && y > 34;
    const masts = Math.abs(x + 27.4) < 0.5 && y > 32;
    // Welding this deck to the inside of the wall bends the sill up into
    // the doorway. Keep the floor level and the doorway square.
    const landing = tex === 'limewood' && x > 9 && x < 21 && y > 41.7 && y < 42;
    const wall = tex === 'plank' && z < -11.4;
    return gate || drum || bunting || masts || landing || wall;
  }
  if (id === 'selvage.mooring') {
    // Pink arms and their little flags, above the roof of the Run.
    const arms = x > 6 && y > 3 && y < 39 && Math.abs(z - 1) < 1 && (tex === 'twist' || tex === 'weave');
    // Seen nearly edge-on from the reels. The grid would weld each
    // button to its binding, leaving gaps in the underside of the dish.
    const buttons = Math.abs(x - 3) < 0.5 && Math.abs(z - 1) < 0.5 && (Math.abs(y) < 0.4 || (y > 12 && y < 36));
    return arms || buttons;
  }
  if (id === 'thrums.tollroad') {
    // The front of the town: the gable over the toll gate and the turret beside it. Welded to a grid they were a heap of folded boards.
    const gable = x > 34.5 && y > 14.4 && Math.abs(z - 0.3) < 6.5 && tex !== 'twist';
    const turret = Math.hypot(x - TURRET[0], z - TURRET[1]) < 2.4 && y > 3;
    return gable || turret;
  }
  return false;
}

const old = existsSync(OUT) ? Object.fromEntries([...readFileSync(OUT, 'utf8').matchAll(/^ {2}'([\w.]+)': '([^']*)',$/gm)].map((m) => [m[1], m[2]])) : {};
const was = existsSync(OUT) ? [...(/outlooks = new Set\(\[([^\]]*)/.exec(readFileSync(OUT, 'utf8'))?.[1] ?? '').matchAll(/'([\w.]+)'/g)].map((m) => m[1]) : [],
  looks = [];
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { members } = await load('world/frame.ts'),
    { sheetNames } = await load('world/vistas/brush.ts'),
    made = {};
  for (const [id, room] of atlas.rooms) {
    if (id.startsWith('proof.')) continue;
    if (names.length && !names.some((n) => id === n || id.startsWith(n + '.'))) {
      if (old[id]) made[id] = old[id];
      if (was.includes(id)) looks.push(id);
      continue;
    }
    const it = makeShape(id, []);
    let st = await it.next();
    while (!st.done) st = await it.next();
    const s = st.value;
    if (s.bare || s.broken) continue;
    // The last cloth isn't woven until the end: from elsewhere it would be a white slab in the air.
    if (id === 'reed.hook') continue;
    if (!room.plan.open) {
      if (s.far) looks.push(id);
      continue;
    }
    const panels = skins(room, s.meshes, sheetNames);
    const [x, y, z] = room.plan.at,
      framed = members.filter((m) => m.max[0] > x - 80 && m.min[0] < x + 80 && m.max[2] > z - 80 && m.min[2] < z + 80),
      inFrame = (p) => framed.some((m) => [0, 1, 2].every((i) => p[i] > m.min[i] - 0.45 && p[i] < m.max[i] + 0.45));
    // One list of corners that know their neighbours.
    const at = [],
      tris = [],
      key = new Map(),
      weld = (p) => {
        const k = p.map((v) => Math.round(v * 50)).join();
        let i = key.get(k);
        if (i === undefined) key.set(k, (i = at.push(p) - 1));
        return i;
      };
    for (const m of s.meshes) {
      // The open fringe by the gate becomes a solid luminous rectangle
      // without its alpha mask. Leave it to the real room.
      if (id === 'creel.threadbridge' && m.tex === 'strung') continue;
      const tex = id === 'selvage.mooring' && m.tex === 'reediron' ? 'boneplaster' : as[m.tex] ?? (sheetNames.includes(m.tex) ? m.tex : 'plain');
      if (!tex) continue;
      for (let i = 0; i < m.index.length; i += 3) {
        const c = [0, 1, 2].map((k) => m.index[i + k]),
          p = c.map((j) => [m.pos[j * 3], m.pos[j * 3 + 1], m.pos[j * 3 + 2]]);
        if (p.every(inFrame)) continue;
        let rgb = [0, 1, 2].map((k) => c.reduce((a, j) => a + m.rgb[j * 3 + k], 0) / 3);
        // The pink of the arms that hold a line speaks to whoever stands among them. From elsewhere it is faded wood.
        if (id === 'selvage.mooring' && rgb[0] > 4 * rgb[1] && rgb[2] > 1.8 * rgb[1]) rgb = [0.3, 0.13, 0.13];
        tris.push({ v: p.map(weld), tex: sheetNames.indexOf(tex), rgb, double: m.double });
      }
    }
    // The model stands in for all of it.
    const good = well[id] && model(s.meshes, sheetNames, (p, tex) => tex === 'sv-wash' || !p.every(inFrame), well[id]);
    // Pieces: whatever hangs together.
    const up = at.map((_, i) => i),
      root = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
    for (const t of tris) {
      up[root(t.v[1])] = root(t.v[0]);
      up[root(t.v[2])] = root(t.v[0]);
    }
    const pieces = new Map();
    for (const t of tris) {
      const r = root(t.v[0]);
      (pieces.get(r) ?? pieces.set(r, []).get(r)).push(t);
    }
    const sticks = [],
      fine = [],
      big = [];
    for (const list of pieces.values()) {
      const pts = [...new Set(list.flatMap((t) => t.v))].map((i) => at[i]),
        mid = [0, 1, 2].map((k) => pts.reduce((a, p) => a + p[k], 0) / pts.length),
        far = pts.reduce((a, p) => (Math.hypot(...p.map((v, k) => v - mid[k])) > Math.hypot(...a.map((v, k) => v - mid[k])) ? p : a)),
        len = Math.hypot(...far.map((v, k) => v - mid[k])) || 1,
        dir = far.map((v, k) => (v - mid[k]) / len),
        along = pts.map((p) => p.reduce((a, v, k) => a + (v - mid[k]) * dir[k], 0)),
        off = Math.max(...pts.map((p, i) => Math.hypot(...p.map((v, k) => v - mid[k] - dir[k] * along[i])))),
        [a, b] = [Math.min(...along), Math.max(...along)],
        rgb = [0, 1, 2].map((k) => list.reduce((s, t) => s + t.rgb[k], 0) / list.length);
      const tex = sheetNames[list[0].tex],
        local = [mid[0] - x, mid[1] - y, mid[2] - z],
        [u, h, w] = local,
        rail = id === 'creel.threadbridge' && tex === 'plank' && h > 42.2 && h < 42.9 && (Math.abs(u - 20.2) < 0.12 || Math.abs(w - 7.2) < 0.12);
      // A ladder stitch painted flat on either face of a stave mustn't
      // turn into a pole as wide as the whole row of stitches.
      if (id === 'selvage.mooring' && tex === 'plain' && off < 0.8 && len > 2.5 && Math.abs(dir[1]) > 0.95) continue;
      if (landmark(id, local, tex)) {
        for (const t of list) {
          // The dark stripes on the tally sheet swallow the thread at this size.
          if (tex === 'tally') t.tex = sheetNames.indexOf('plain');
          fine.push(t);
          if (t.double) fine.push({ ...t, v: [...t.v].reverse() });
        }
      } else if (rail || (off < 0.8 && b - a > 3 && off > 0.05)) {
        sticks.push({ a: mid.map((v, k) => v + dir[k] * a), b: mid.map((v, k) => v + dir[k] * b), r: Math.max(off, 0.04), tex: list[0].tex, rgb, worth: rail ? Infinity : (b - a) * off ** 0.7 });
      }
      // A long cable with sag won't fit a straight stick. Welding across its width leaves isolated spikes over the cloth it carries.
      else if (off >= 0.8 && b - a > 15 * off && tex === 'twist') fine.push(...list);
      else if (len > 1.5) big.push(...list);
    }
    // A few cables are kept as they are. A whole warp of them is a surface, and is thinned like one.
    if (!landmark(id, [0, 0, 0], '') && fine.length > 2500) big.push(...fine.splice(0));
    // Corners in one cell become one, in their middle. The cells grow until it's few enough.
    const limit = most[id] ?? 620;
    let out = [],
      spots = [];
    for (let cell = 0.55; ; cell *= 1.12) {
      const cells = new Map(),
        of = new Map();
      for (const t of big)
        for (const i of t.v) {
          if (of.has(i)) continue;
          const k = at[i].map((v) => Math.floor(v / cell)).join(),
            c = cells.get(k) ?? cells.set(k, { n: 0, p: [0, 0, 0], i: cells.size }).get(k);
          c.n++;
          at[i].forEach((v, j) => (c.p[j] += v));
          of.set(i, c);
        }
      const seen = new Set();
      out = [];
      for (const t of big) {
        const [a, b, c] = t.v.map((i) => of.get(i).i);
        if (a === b || b === c || a === c) continue;
        for (const v of t.double ? [[a, b, c], [a, c, b]] : [[a, b, c]]) {
          const lo = v.indexOf(Math.min(...v)),
            turned = [v[lo], v[(lo + 1) % 3], v[(lo + 2) % 3]],
            k = turned.join();
          if (seen.has(k)) continue;
          seen.add(k);
          out.push({ v: turned, tex: t.tex, rgb: t.rgb, double: t.double });
        }
      }
      spots = [...cells.values()].map((c) => c.p.map((v) => v / c.n));
      if (out.length <= limit) break;
    }
    if (good) {
      out = good.out;
      spots = good.at;
      fine.length = sticks.length = 0;
    }
    const fineCorners = new Map();
    for (const t of fine) {
      for (const i of t.v) if (!fineCorners.has(i)) fineCorners.set(i, spots.push(at[i]) - 1);
      out.push({ ...t, v: t.v.map((i) => fineCorners.get(i)) });
    }
    let few = sticks.sort((p, q) => q.worth - p.worth).slice(0, Math.round(limit / 9));
    // Moving threads and line rings are absent from a room's static bake.
    const cord = (a, b, r, tint) => {
      const world = (p) => [p[0] + x, p[1] + y, p[2] + z];
      few.push({ a: world(a), b: world(b), r, tex: sheetNames.indexOf('twist'), rgb: new T.Color(tint).toArray() });
    };
    if (id === 'creel.threadbridge') {
      const { THREADS } = await load('world/regions/creel/sites.ts');
      const { RED, threads } = await load('world/kits/creel.ts');
      const middle = (THREADS.n - 1) / 2;
      for (let i = 0; i < THREADS.n; i++) {
        const lane = (i - middle) * THREADS.apart;
        for (const { a, b } of [THREADS.one, THREADS.two])
          cord([a[0], a[1], lane], [b[0], b[1], lane], 0.07, i === middle ? RED : threads[2]);
      }
    }
    if (id === 'selvage.mooring') {
      for (const { at: [u, v, w] } of s.marks.ring) {
        if (v > 38) continue;
        const rim = (i) => [u + 0.27 * Math.sin(i * Math.PI / 4), v + 0.27 * Math.cos(i * Math.PI / 4), w];
        cord([u, v + 1, w], rim(0), 0.035, 0x6d6a66);
        for (let i = 0; i < 8; i++) cord(rim(i), rim(i + 1), 0.05, 0xf0bc55);
      }
    }
    // What has lost its rope or its post on the way here would hang in the air: away with it.
    const lone = new Set(
      heaps([...out.map((t) => [...t.v.flatMap((i) => spots[i]), t]), ...few.map((t) => [...t.a, ...t.b, ...t.b, t]), ...panels.map((p) => [...[[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1]].flatMap(([u, v]) => [0, 1, 2].map((k) => (k === p.ax ? p.at : k === p.u ? u : v))), p])], 1)
        .slice(1)
        .filter((q) => q.lo[1] > y + (q.list.length < 60 ? 1 : 2.5))
        // The hen and her nest sit on the mast, which is the loom's and drawn with it.
        .filter((q) => id !== 'crown.weathercock' || q.hi[1] < y + 85)
        .flatMap((q) => [...q.of]),
    );
    out = out.filter((t) => !lone.has(t));
    few = few.filter((t) => !lone.has(t));
    // A rail that lay on legs too short to be a stick (a clothes horse): level, low, and nothing that is drawn within half a metre of it.
    const solid = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(Float32Array.from(out.flatMap((t) => t.v.flatMap((i) => spots[i]))), 3)),
      near = out.length ? new MeshBVH(solid) : null,
      gap = (p, t) => new T.Line3(new T.Vector3(...t.a), new T.Vector3(...t.b)).closestPointToPoint(p, true, new T.Vector3()).distanceTo(p);
    few = few.filter((t) => {
      const lie = Math.min(t.a[1], t.b[1]) - y;
      if (lie < 0.6 || lie > 3 || Math.abs(t.a[1] - t.b[1]) > 0.3) return true;
      return Array.from({ length: 13 }, (_, i) => new T.Vector3(...t.a).lerp(new T.Vector3(...t.b), i / 12)).some((p) => (near?.closestPointToPoint(p)?.distance ?? 9) < 0.5 || few.some((o) => o !== t && gap(p, o) < 0.5));
    });
    const used = [...new Set(out.flatMap((t) => t.v))],
      place = new Map(used.map((i, n) => [i, n]));
    // Whole numbers of 1 cm from the room's own point; colour as painted, not as light.
    // Three overlapping halos behind the reel would burn out the gate.
    const lamps = s.lamps.filter((l) => l.color[0] > l.color[2] && l.power > 0.3 && !(id === 'creel.threadbridge' && l.at[1] > y + 42)).sort((p, q) => q.radius * q.power - p.radius * p.power).slice(0, id === 'selvage.town' ? 60 : 14),
      // Chimneys smoke: a lamp with lint for a colour is smoke (world/vistas/regions.ts).
      flues = good ? (s.marks.flue ?? []).map((f) => [f.at[0] + x, f.at[1] + y, f.at[2] + z]) : [],
      w = [used.length, out.length, few.length, panels.length, lamps.length + flues.length],
      cm = (p) => [p[0] - x, p[1] - y, p[2] - z].map((v) => Math.round(v * 100)),
      ink = (t) => {
        const c = t.rgb.map((v) => Math.min(255, Math.round(Math.max(0, v) ** (1 / 2.2) * 255)));
        return [c[0] | (c[1] << 8), c[2] | ((t.tex | (t.double ? 128 : 0) | (Math.max(...t.rgb) > 0.95 ? 64 : 0)) << 8)];
      };
    for (const i of used) w.push(...cm(spots[i]));
    for (const t of out) w.push(...t.v.map((i) => place.get(i)), ...ink(t));
    for (const t of few) w.push(...cm(t.a), ...cm(t.b), Math.max(2, Math.round(t.r * 100)), ...ink(t));
    // Panels: which way they look, from corner to corner.
    for (const p of panels) {
      const c = [0, 1].map((k) => {
        const q = [0, 0, 0];
        q[p.ax] = p.at;
        q[p.u] = k ? p.u1 : p.u0;
        q[p.v] = k ? p.v1 : p.v0;
        return q;
      });
      w.push(p.ax * 2 + (p.s > 0 ? 1 : 0), ...cm(c[0]), ...cm(c[1]), ((p.tint >> 16) & 255) | (p.tint & 0xff00), (p.tint & 255) | (p.tex << 8));
    }
    for (const l of lamps) w.push(...cm(l.at), Math.round(l.radius * 100), ...ink({ rgb: l.color.map((v) => Math.min(0.94, v)), tex: 0 }));
    for (const f of flues) w.push(...cm(f), 100, ...ink({ rgb: [0.7, 0.62, 0.58], tex: sheetNames.indexOf('lint') }));
    made[id] = Buffer.from(Uint16Array.from(w.map((v) => v & 65535)).buffer).toString('base64');
    console.log(`${id}  ${lone.size ? `${lone.size} left out because they hung in the air, ` : ''}${tris.length} triangles, ${out.length} and ${few.length} sticks seen from afar, ${panels.length} panels on its outside, ${(made[id].length / 1024).toFixed(1)} kB`);
  }
  writeFileSync(
    OUT,
    `/** Written by tools/underloom/anatomy/far.mjs, not by hand: every room without walls as it looks from elsewhere, made from the room itself. Corners, triangles, sticks, panels, lamps. */\nexport const stand: Record<string, string> = {\n${Object.entries(made).map(([k, v]) => `  '${k}': '${v}',\n`).join('')}};\n/** Closed rooms with a window or a gap. */\nexport const outlooks = new Set([${looks.map((id) => `'${id}'`).join(', ')}]);\n`,
  );
  console.log(`${OUT}: ${Object.keys(made).length} rooms, ${looks.length} closed ones that look out, ${(Object.values(made).join('').length / 1024).toFixed(0)} kB`);
} finally {
  await vite.close();
}
process.exit(0);
