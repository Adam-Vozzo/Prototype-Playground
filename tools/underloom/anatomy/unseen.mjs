// What of a room nobody can ever see: node tools/underloom/anatomy/unseen.mjs <region.room> [--step 1.4] [--not x0,x1,y0,y1,z0,z1;...] [--again] [--dry]
// Draws the room from every place where there is ground to stand on and air to look through (at the height of the hero's eyes, of a jump and of the camera), from the air over it, from all
// round it, and, as if its walls were air, from wherever one can stand in the rooms its doors lead to, if one can look out of those; each face in a colour of its own, and as it is at every stage of the story. What never came up is written to world/regions/<region>/unseen.ts, and
// areas/unseen.ts leaves it out: solid as before, but not drawn. Run it again when the room has changed much: what has moved since is drawn again, and costs triangles, no more than that.
//   --not   boxes in the room's own space where nobody can be, though there would be room: under a quay, behind a wall
//   --again keep of the list there is only what isn't seen this time either: for a second look with a finer step
//   --dry   only say how much it would be
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from '../browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'),
  HOME = '/src/prototypes/underloom/',
  opt = (name, or) => (process.argv.includes('--' + name) ? process.argv[process.argv.indexOf('--' + name) + 1] : or),
  id = process.argv[2],
  [region] = (id ?? '').split('.'),
  step = +opt('step', 1.4),
  not = opt('not', '').split(';').filter(Boolean).map((b) => b.split(',').map(Number)),
  OUT = join(ROOT, `src/prototypes/underloom/world/regions/${region}/unseen.ts`);
const vite = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  cacheDir: join(tmpdir(), 'underloom-room'),
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule(HOME + p),
  { makeShape, atlas } = await load('world/shapes.ts'),
  { Mason } = await load('areas/mason.ts'),
  { blinkers, named } = await load('areas/unseen.ts'),
  { outlooks } = await load('world/vistas/stand.ts'),
  { DREAMT } = await load('world/bake.ts');
(await load('areas/selvage/paint.ts')).paintSelvage();
if (!atlas.rooms.has(id)) throw new Error(`No room is called ${id}`);
blinkers.off = true;
const at = atlas.rooms.get(id).plan.at;

// What is only solid is drawn first and then thrown away: it hides nothing.
let clipping = false;
const clip = Mason.prototype.clip;
Mason.prototype.clip = function (...a) {
  clipping = true;
  clip.apply(this, a);
  clipping = false;
};
// Every face as it is made: its name, and where in which batch its triangles are.
let faces = [];
const quad = Mason.prototype.quad;
Mason.prototype.quad = function (a, b, c, d, coat, ...rest) {
  if (this.capture || coat.unseen || clipping) return quad.call(this, a, b, c, d, coat, ...rest);
  const batch = this.batch(coat),
    from = batch.index.length;
  quad.call(this, a, b, c, d, coat, ...rest);
  if (batch.index.length > from) faces.push({ name: named(this, [a, b, c, d], ...at), batch, from, to: batch.index.length });
};
async function built(flags, id_ = id) {
  faces = [];
  const it = makeShape(id_, flags);
  let s = await it.next();
  while (!s.done) s = await it.next();
  if (s.value.broken) throw new Error(s.value.broken);
  return { s: s.value, faces };
}

/** Where one can stand in the rooms next to this one that one looks out of, on whatever is solid there; and what is about: a wide ring of places outside, up to well over it. */
async function around() {
  const list = [],
    ways = Object.values(atlas.doorways(id)),
    [w, h, d] = atlas.rooms.get(id).plan.size;
  for (const next of new Set(ways.map((q) => q.to).filter((r) => atlas.rooms.get(r)?.plan.at && (atlas.rooms.get(r).plan.open || outlooks.has(r))))) {
    const { s } = await built([], next),
      { pos, index } = s.solid,
      found = new Map();
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => [0, 1, 2].map((k) => pos[index[i + j] * 3 + k])),
        u = b.map((v, k) => v - a[k]),
        v = c.map((q, k) => q - a[k]),
        x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (x[1] / (Math.hypot(...x) || 1) < 0.64) continue;
      const n = Math.min(60, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / 1.5));
      for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) {
        const e = a.map((o, k) => o + (u[k] * p) / n + (v[k] * q) / n);
        e[1] += 1.7;
        const key = e.map((o) => Math.round(o / 3)).join();
        if (!found.has(key)) found.set(key, e);
      }
    }
    console.log(`from ${next}: ${found.size} places`);
    list.push(...found.values());
  }
  for (const far of [6, 30, 70]) for (let i = 0; i < 40; i++) for (const up of [0.03, 0.1, 0.2, 0.35, 0.6, 1]) {
    const a = (i / 40) * 2 * Math.PI,
      k = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    list.push([at[0] + Math.sin(a) * (w / 2 + far) * k, at[1] + h * up, at[2] + Math.cos(a) * (d / 2 + far) * k]);
  }
  return list;
}

/** Where one can be: over any ground, wherever the air there is joined to the sky (or to a door). */
function eyes(solid, ways) {
  const { pos, index } = solid,
    S = 0.5,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], pos[i]);
    hi[i % 3] = Math.max(hi[i % 3], pos[i]);
  }
  for (let k = 0; k < 3; k++) {
    lo[k] -= 2;
    hi[k] += 3;
  }
  const N = hi.map((v, k) => Math.ceil((v - lo[k]) / S)),
    full = new Uint8Array(N[0] * N[1] * N[2]),
    open = new Uint8Array(full.length),
    cell = (x, y, z) => x + N[0] * (y + N[1] * z),
    of = (p) => {
      const g = p.map((v, k) => Math.floor((v - lo[k]) / S));
      return g.some((v, k) => v < 0 || v >= N[k]) ? -1 : cell(...g);
    },
    ground = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => [0, 1, 2].map((k) => pos[index[i + j] * 3 + k])),
      u = b.map((v, k) => v - a[k]),
      w = c.map((v, k) => v - a[k]),
      n = Math.min(400, Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...u.map((v, k) => v - w[k]))) / 0.22))),
      x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      up = x[1] / (Math.hypot(...x) || 1) > 0.64;
    for (let p = 0; p <= n; p++)
      for (let q = 0; q <= n - p; q++) {
        const e = a.map((v, k) => v + (u[k] * p) / n + (w[k] * q) / n);
        full[of(e)] = 1;
        if (up) ground.push(e);
      }
  }
  // The air: in from the sky, and in from every door.
  const doors = ways.map((q) => {
      const d = { n: [0, 0, -1], s: [0, 0, 1], e: [1, 0, 0], w: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] }[q.face];
      return { q, d };
    }),
    todo = [cell(1, N[1] - 2, 1)];
  for (const { q, d } of doors) {
    const c = of([0, 1, 2].map((k) => q.at[k] + at[k] + (k === 1 ? 1 : 0) - d[k] * 0.8));
    if (c >= 0 && !full[c]) todo.push(c);
  }
  for (const c of todo) open[c] = 1;
  while (todo.length) {
    const c = todo.pop(),
      x = c % N[0],
      y = Math.floor(c / N[0]) % N[1],
      z = Math.floor(c / N[0] / N[1]);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const [X, Y, Z] = [x + dx, y + dy, z + dz];
      if (X < 0 || Y < 0 || Z < 0 || X >= N[0] || Y >= N[1] || Z >= N[2]) continue;
      const k = cell(X, Y, Z);
      if (full[k] || open[k]) continue;
      open[k] = 1;
      todo.push(k);
    }
  }
  const found = new Map();
  for (const p of ground)
    for (const h of [0.9, 2.1, 4.4]) {
      const e = [p[0], p[1] + h, p[2]],
        c = of(e);
      if (c < 0 || !open[c]) continue;
      const key = [Math.round(e[0] / step), Math.round(e[1] / 1.4), Math.round(e[2] / step)].join();
      if (!found.has(key)) found.set(key, e);
    }
  const list = [...found.values()],
    big = Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 16;
  // From the air, for whoever falls in or stands on a hill.
  for (const h of [0.35, 0.55, 0.8, 1.1]) for (let x = lo[0] + big / 2; x < hi[0]; x += big) for (let z = lo[2] + big / 2; z < hi[2]; z += big) {
    const e = [x, at[1] + h * atlas.rooms.get(id).plan.size[1], z],
      c = of(e);
    if (c < 0 || open[c]) list.push(e);
  }
  for (const { q, d } of doors) for (const a of [-1, 1, 3, 6]) for (const h of [1.2, 2.6]) for (const s of [-0.35, 0, 0.35]) list.push([q.at[0] + at[0] + d[0] * a + d[2] * s * q.wide, q.at[1] + at[1] + (d[1] ? d[1] * a : h), q.at[2] + at[2] + d[2] * a + d[0] * s * q.wide]);
  return list.filter((e) => {
    const [x, y, z] = e.map((v, k) => v - at[k]);
    return !not.some(([x0, x1, y0, y1, z0, z1]) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1);
  });
}

/** In the page: the faces that come up, with one number for each, from all the eyes and in all six directions. */
async function look({ pos, kind, face, count, eyes, floor }) {
  const un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer,
    P = new Float32Array(un(pos)),
    K = new Uint8Array(un(kind)),
    F = new Float32Array(un(face)),
    n = K.length,
    R = 320,
    canvas = document.createElement('canvas');
  // All six directions beside one another: reading them back is what takes the time.
  canvas.width = R * 3;
  canvas.height = R * 2;
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }),
    program = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, '#version 300 es\nin vec3 p; in float f; uniform mat4 m; uniform float dark; flat out highp uint id; void main(){ id = dark > .5 ? 0u : uint(f) + 1u; gl_Position = m * vec4(p, 1.); }'],
    [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; flat in highp uint id; out vec4 c; void main(){ c = vec4(float(id & 255u), float((id >> 8u) & 255u), float((id >> 16u) & 255u), 255.) / 255.; }'],
  ]) {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(program, o);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.bindAttribLocation(program, 1, 'f');
  gl.linkProgram(program);
  gl.useProgram(program);
  for (const [i, data, size] of [[0, P, 3], [1, F, 1]]) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
  }
  const runs = [];
  for (let s = 0, i = 1; i <= n; i++) if (i === n || K[i] !== K[s]) {
    runs.push([K[s], s, i - s]);
    s = i;
  }
  gl.enable(gl.DEPTH_TEST);
  const dark = gl.getUniformLocation(program, 'dark'),
    um = gl.getUniformLocation(program, 'm'),
    seen = new Uint8Array(count + 1),
    px = new Uint8Array(R * R * 24),
    [near, far] = [0.1, 300],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    tally = () => {
      gl.readPixels(0, 0, R * 3, R * 2, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 0; i < px.length; i += 4) seen[px[i] | (px[i + 1] << 8) | (px[i + 2] << 16)] = 1;
    };
  let k = 0;
  for (const e of eyes) {
    const views = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]]].map(([f, u]) => {
      const z = f.map((v) => -v),
        V = [cross(f, u), u, z].map((v) => [...v, -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2])]),
        M = new Float32Array(16);
      for (let c = 0; c < 4; c++) M.set([V[0][c], V[1][c], ((far + near) / (near - far)) * V[2][c] + (c === 3 ? (2 * far * near) / (near - far) : 0), -V[2][c]], c * 4);
      return M;
    });
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // What has one side, what has two, and then what has holes: that hides nothing that is behind it.
    for (const pass of [0, 1, 2]) {
      if (pass === 2) {
        tally();
        gl.depthMask(false);
      }
      if (pass) gl.disable(gl.CULL_FACE);
      else gl.enable(gl.CULL_FACE);
      views.forEach((M, i) => {
        gl.viewport((i % 3) * R, Math.floor(i / 3) * R, R, R);
        gl.uniformMatrix4fv(um, false, M);
        for (const [t, s, c] of runs) if (t === pass) gl.drawArrays(gl.TRIANGLES, s * 3, c * 3);
        // From below there is something under the floor, drawn elsewhere: one doesn't look up through it.
        if (pass || e[1] > floor) return;
        gl.uniform1f(dark, 1);
        gl.cullFace(gl.FRONT);
        for (const [t, s, c] of runs) if (t === pass) gl.drawArrays(gl.TRIANGLES, s * 3, c * 3);
        gl.cullFace(gl.BACK);
        gl.uniform1f(dark, 0);
      });
    }
    tally();
    if (!(++k % 20)) await new Promise((r) => setTimeout(r));
  }
  return [...seen.slice(1)];
}

const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'),
  beyond = await around(),
  first = await built([]),
  flags = Object.keys(first.s.asked).filter((f) => f.startsWith('#') && f !== DREAMT);
// All that has happened, and what is only asked for then.
for (let was = -1; was !== flags.length; ) {
  was = flags.length;
  for (const f of Object.keys((await built(flags)).s.asked)) if (f.startsWith('#') && f !== DREAMT && !flags.includes(f)) flags.push(f);
}
// Nothing yet, everything, and everything but one: whatever one thing hides shows without it.
const stages = [[], ...(flags.length ? [flags, ...(flags.length > 1 ? flags.map((f) => flags.filter((g) => g !== f)) : [])] : [])],
  seen = new Set(),
  all = new Map();
const browser = await launch(),
  page = await browser.newPage();
await page.goto('about:blank');
try {
  for (const stage of stages) {
    const { s, faces } = await built(stage),
      list = [...eyes(s.solid, Object.values(atlas.doorways(id))), ...beyond],
      pos = [],
      kind = [],
      face = [];
    const sort = ({ batch }) => (batch.sway || /grass|lace|cut|leaf|drip|strands|net|wisp|glass|pane/.test(batch.tex) ? 2 : batch.double ? 1 : 0);
    // By sort, so that each is drawn at one go.
    faces.sort((p, q) => sort(p) - sort(q));
    faces.forEach((f, i) => {
      const { name, batch, from, to } = f,
        k = sort(f);
      all.set(name, (to - from) / 3);
      for (let j = from; j < to; j += 3) {
        for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) pos.push(batch.pos[batch.index[j + q] * 3 + c]);
        kind.push(k);
        face.push(i, i, i);
      }
    });
    const came = await page.evaluate(look, { pos: b64(new Float32Array(pos)), kind: b64(new Uint8Array(kind)), face: b64(new Float32Array(face)), count: faces.length, eyes: list, floor: at[1] + 0.2 });
    came.forEach((v, i) => v && seen.add(faces[i].name));
    const never = (name) => !seen.has(name);
    console.log(`${stage.length ? stage.join(' ') : 'at first'}: ${s.tris} triangles, ${list.length} places to look from, ${faces.reduce((n, f) => n + (never(f.name) ? (f.to - f.from) / 3 : 0), 0)} never seen so far`);
  }
} finally {
  await browser.close();
}
const before = existsSync(OUT) && process.argv.includes('--again') ? (readFileSync(OUT, 'utf8').match(new RegExp(`'${id}': '([\\w-]*)'`))?.[1] ?? '').match(/.{5}/g) ?? [] : null,
  names = [...all.keys()].filter((n) => !seen.has(n) && (!before || before.includes(n))).sort();
if (!process.argv.includes('--dry')) {
  const rooms = {};
  if (existsSync(OUT)) for (const [, r, list] of readFileSync(OUT, 'utf8').matchAll(/^  '([\w.]+)': '([\w-]*)',$/gm)) rooms[r] = list;
  rooms[id] = names.join('');
  writeFileSync(
    OUT,
    `/** Written by tools/underloom/anatomy/unseen.mjs, not by hand: the faces nobody can see from anywhere, by name (areas/unseen.ts). Last made with: ${process.argv.slice(2).join(' ')} */\nexport const unseen: Record<string, string> = {\n${Object.entries(rooms).map(([r, list]) => `  '${r}': '${list}',\n`).join('')}};\n`,
  );
}
console.log(`${names.length} faces of ${all.size}`);
await vite.close();
