/**
 * The same view in two dresses, to choose a style by. Run by looks.mjs. Nothing of this is in the game: rooms are made in the page (worker=0), and
 * before one is made this wraps `Mason.quad` (every face of every room passes there), changes the palettes and the grade, and paints a few sheets.
 *
 *   soft: the town's way. One family of colour a view, quiet sheets, haze with depth in it, lamps the only warm thing.
 *   loud: the Heap's and Mothwood's way. Big faces are sewn from strong cloth, little haze, full contrast.
 *   now:  as the game is.
 *
 * The place, the camera, the hero, the lamps and the hour are the same in all three. What is merely bad in the Heap is mended in both dresses: its
 * paint is laid by the slope, so that it doesn't stretch, and some day comes down its chute.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  look = q.get('look') ?? 'now',
  src = '/src/prototypes/underloom/',
  { Mason } = await import(src + 'areas/mason.ts'),
  { Light } = await import(src + 'look/light.ts'),
  { metres, pixels, recipe, cutouts, known } = await import(src + 'look/paint.ts'),
  { texels } = await import(src + 'look/pigments.ts'),
  { palettes } = await import(src + 'world/palettes.ts'),
  soft = look === 'soft',
  loud = look === 'loud';

/* ---- colours, as the eye counts them (sRGB, 0..1) ---- */
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => v / 255),
  hex = (c) => c.reduce((n, v) => (n << 8) | Math.round(255 * Math.min(1, Math.max(0, v))), 0),
  lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b,
  blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  /** Of the same brightness, but of the family's hue. `k`: how far. */
  into = (c, family, k) => blend(c, family.map((v) => (v * lum(c)) / lum(family)), k),
  full = (c, k) => blend([lum(c), lum(c), lum(c)], c, k),
  dim = (h, k) => hex(rgb(h).map((v) => v * k)),
  hash = (...n) => { const s = Math.sin(n.reduce((a, v, i) => a + v * [127.1, 311.7, 74.7, 269.5][i], 3.3)) * 43758.5453; return s - Math.floor(s); },
  noise = (x, y, z) => {
    const f = [x, y, z].map(Math.floor), t = [x, y, z].map((v, i) => { const k = v - f[i]; return k * k * (3 - 2 * k); });
    let s = 0;
    for (let i = 0; i < 8; i++) { const o = [i & 1, (i >> 1) & 1, i >> 2]; s += hash(f[0] + o[0], f[1] + o[1], f[2] + o[2]) * o.reduce((w, v, j) => w * (v ? t[j] : 1 - t[j]), 1); }
    return s;
  };
const FAMILY = { 'thrums.heap': rgb(0xb9a488), 'thrums.tollroad': rgb(0xbcab7c), 'selvage.town': rgb(0xcbb084) },
  DYE = { madder: 0xa5392f, indigo: 0x35558c, weld: 0xc4922f, cream: 0xe8dcba, bottle: 0x2f6a55, plum: 0x74385a, rose: 0xc8776a, sky: 0x7f9fb8 };
let family = FAMILY['thrums.heap'],
  room = 'thrums.heap';
/** Which room is being made? The one its mason's first frame was moved to. Neighbours are made while one looks at something else. */
const { atlas } = await import(src + 'world/shapes.ts'),
  homes = new Map([...atlas.rooms].filter(([, r]) => r.plan.at).map(([id, r]) => [r.plan.at.join(), id])),
  known_ = new WeakMap();
function whose(m) {
  let id = known_.get(m);
  if (!id) {
    const e = (m.stack[1] ?? m.stack[0]).elements;
    id = homes.get([e[12], e[13], e[14]].join());
    if (!id) return;
    known_.set(m, id);
  }
  room = FAMILY[id] ? id : id.startsWith('selvage') ? 'selvage.town' : /tollroad|fringe|westfray/.test(id) ? 'thrums.tollroad' : 'thrums.heap';
  family = FAMILY[room];
}

/* ---- sheets: the same ones, quieter or crisper ---- */
function resheet(name) {
  if (!known(name) || cutouts.has(name) || name === 'plain') return name;
  const as = `${name}~${look}`;
  if (metres[as]) return as;
  metres[as] = metres[name] ?? 3;
  recipe(as, () => {
    const p = pixels(name), d = new Uint8Array(p.data), mean = [0, 0, 0], n = d.length / 4, [con, sat] = soft ? [0.78, 0.6] : [1.15, 1.2];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) mean[i % 4] += d[i] / n;
    for (let i = 0; i < d.length; i += 4) {
      const c = full([0, 1, 2].map((j) => (mean[j] + (d[i + j] - mean[j]) * con) / 255), sat);
      for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, Math.max(0, c[j] * 255));
    }
    return texels(d, p.w, p.h, false);
  });
  return as;
}
cutouts.add('stitch');
metres.stitch = 0.42;
recipe('stitch', () => {
  const d = new Uint8Array(24 * 8 * 4);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 24; x++) d.set([236, 224, 192, x > 4 && x < 17 && y > 1 && y < 6 ? 255 : 0], (y * 24 + x) * 4);
  return texels(d, 24, 8);
});

/* ---- faces ---- */
const quad = Mason.prototype.quad,
  V = (p) => new T.Vector3(...p),
  wood = /plank|wood|oak|board|rack$|tar|beech|panelled|parquet|stave|batten|crate|door/,
  roof = /shingle|slates|corrugate|roofiron|copperroof|snowroof/,
  patchy = /^(folded|weave|quilt|damask|cloth|awning|carpet|finished|racked|wound)$/;
/** Paint a heap by the way each face looks, so that steep sides don't draw it out in streaks. */
function bySlope(p, n, s) {
  const [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
  return p.map((v) => (y >= x && y >= z ? [v[0] / s, -v[2] / s] : x > z ? [v[2] / s, v[1] / s] : [v[0] / s, v[1] / s]));
}
/** Sew a big face out of pieces: dark seams, each piece a cloth and a dye of its own, and a line of stitches along two of its sides. */
function sewn(m, P, n, lu, lv, coat, o) {
  // On a floor or a roof the pieces lie edge to edge in place of the face, or they would bury what lies on it.
  if (!o.flat) quad.call(m, P(0, 0), P(1, 0), P(1, 1), P(0, 1), { ...coat, tex: 'felt', tint: o.seam ?? 0x2a2024 });
  const rows = Math.max(1, Math.round(lv / o.high)),
    at = m.world(...P(0.5, 0.5)),
    lift = (p, k) => [p[0] + n.x * k, p[1] + n.y * k, p[2] + n.z * k],
    gap = o.flat ? 0 : (o.gap ?? 0.05),
    up = o.flat ? 0 : 0.03;
  let below = -1;
  for (let j = 0; j < rows; j++) {
    const cols = Math.max(1, Math.round(lu / o.wide + (hash(at.x, at.z, j) - 0.5)));
    let u = 0, was = -1;
    for (let i = 0; i < cols; i++) {
      const end = i === cols - 1 ? 1 : (i + 1 + (hash(at.x + i, at.y, j, 2) - 0.5) * 0.5) / cols,
        [s0, s1] = [u + gap / lu, end - gap / lu],
        [t0, t1] = [j / rows + gap / lv, (j + 1) / rows - gap / lv];
      u = end;
      if (s1 <= s0 || t1 <= t0) continue;
      let k = Math.floor(hash(at.x, at.y + j * 1.7, at.z + i * 2.3, 1) * o.of.length);
      while (o.of.length > 2 && (o.of[k][1] === was || o.of[k][1] === below)) k = (k + 1) % o.of.length;
      const [tex, tint] = o.of[k], sheet = resheet(tex), s = metres[sheet], du = hash(i, j, at.x), dv = hash(j, i, at.z),
        w = ((s1 - s0) * lu) / s, h = ((t1 - t0) * lv) / s,
        c = [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)].map((p) => lift(p, up));
      quad.call(m, ...c, { tex: sheet, tint: dim(tint, 0.86 + 0.22 * hash(i, j, at.y, at.x)), solid: o.flat ? coat.solid : false, cell: 1.7, foot: coat.foot }, [[du, dv], [du + w, dv], [du + w, dv + h], [du, dv + h]]);
      if (!o.flat) {
        const e = 0.04, st = { tex: 'stitch', tint: 0xcdbd9c, solid: false, cell: 4 }, L = ((s1 - s0) * lu) / 0.42, H = ((t1 - t0) * lv) / 0.42;
        quad.call(m, ...[P(s0, t0), P(s1, t0), P(s1, t0 + (2 * e) / lv), P(s0, t0 + (2 * e) / lv)].map((p) => lift(p, 0.045)), st, [[0, 0], [L, 0], [L, 1], [0, 1]]);
        quad.call(m, ...[P(s0 + (2 * e) / lu, t0), P(s0 + (2 * e) / lu, t1), P(s0, t1), P(s0, t0)].map((p) => lift(p, 0.045)), st, [[0, 0], [H, 0], [H, 1], [0, 1]]);
      }
      below = was = tint;
    }
  }
}
/** The dyes of a view, and which cloths they come on. A house has a colour of its own, with cream and one other let in. */
function cloths(at) {
  const D = DYE;
  if (room === 'thrums.heap') return [['folded', D.madder], ['folded', D.indigo], ['folded', D.cream], ['weave', D.madder], ['folded', D.madder], ['finished', 0xffffff], ['weave', D.indigo], ['folded', D.weld], ['awning', D.rose], ['folded', D.plum]];
  const sets = [[D.madder, D.cream, D.rose], [D.indigo, D.cream, D.sky], [D.weld, D.cream, D.madder], [D.bottle, D.cream, D.weld], [D.rose, D.cream, D.plum]],
    [a, b, c] = sets[Math.floor(hash(Math.floor(at.x / 11), Math.floor(at.z / 11)) * sets.length)];
  return [['weave', a], ['folded', a], ['finished', b], ['weave', a], ['awning', c], ['folded', b], ['weave', c]];
}
if (look !== 'now')
  Mason.prototype.quad = function (a, b, c, d, coat, uv) {
    whose(this);
    const A = V(a), n = V(c).sub(A).cross(V(d).sub(V(b))).normalize(),
      tex = coat.tex ?? 'plain', tint = rgb(coat.tint ?? 0xffffff), heap = tex === 'thrum' && uv && coat.cell === 99, up = n.clone().transformDirection(this.frame).y,
      first = heap ? this.batch({ ...coat, tex: resheet(tex) }).pos.length / 3 : 0;
    if (coat.glow > 0.3 || tex === 'plain' || cutouts.has(tex) || tex.startsWith('sv-')) return quad.call(this, a, b, c, d, soft && !(coat.glow > 0.3) ? { ...coat, tint: hex(into(tint, family, 0.2)) } : coat, uv);
    if (heap) {
      quad.call(this, a, b, c, d, { ...coat, tex: resheet(tex), tint: 0xffffff }, bySlope([a, b, c, d], n, metres[tex] * 0.6));
      // What it is made of, in drifts: every corner takes its colour from where it lies.
      const o = this.batch({ ...coat, tex: resheet(tex) }), k = new T.Color(),
        ramp = loud ? [DYE.indigo, DYE.cream, DYE.madder, DYE.madder, DYE.weld, DYE.cream, DYE.plum] : [0x94867a, 0xb09c80, 0xd2c09e, 0xa8947c, 0xc4b49a, 0x9d9088];
      for (let i = first; i < o.pos.length / 3; i++) {
        const [x, y, z] = [0, 1, 2].map((j) => o.pos[i * 3 + j]), v = Math.min(0.999, Math.max(0, (noise(x * 0.45, y * 0.45, z * 0.45) * 0.75 + noise(x * 1.3, y * 1.3, z * 1.3) * 0.25 - 0.22) / 0.56)) * (ramp.length - 1), j = Math.floor(v), t = v - j;
        k.setHex(hex(blend(rgb(ramp[j]), rgb(ramp[j + 1]), t * t * (3 - 2 * t))));
        o.rgb.splice(i * 3, 3, k.r, k.g, k.b);
      }
      return;
    }
    // Rags on a heap looked like paving.
    if (uv && tex === 'weave' && coat.uv === 2) return quad.call(this, a, b, c, d, { ...coat, uv: undefined, tex: resheet('thrum'), tint: soft ? hex(into(tint, family, 0.35)) : coat.tint }, bySlope([a, b, c, d], n, metres.thrum * 0.6));
    if (soft) {
      // Strong cloth goes the way of old linen: its own hue is a memory. Everything else moves closer together.
      const strong = Math.max(...tint) - Math.min(...tint) > 0.3 || patchy.test(tex), calm = tex === 'racked' ? 'rack' : tex === 'weave' ? 'cloth' : tex;
      return quad.call(this, a, b, c, d, { ...coat, tex: resheet(calm), tint: hex(into(strong ? blend(tint, rgb(0xe0d0b0), 0.26) : tint, family, strong ? (room === 'thrums.heap' ? 0.1 : 0.26) : 0.18)) }, uv);
    }
    const lu = Math.max(V(b).sub(A).length(), V(c).sub(V(d)).length()), lv = Math.max(V(d).sub(A).length(), V(c).sub(V(b)).length()),
      P = (s, t) => { const lo = blend(a, b, s), hi = blend(d, c, s); return blend(lo, hi, t); },
      whole = V(a).add(V(c)).distanceTo(V(b).add(V(d))) < 0.3 && lu < 90 && lv < 60, at = this.world(...P(0.5, 0.5));
    if (whole && !uv && lu * lv > 3.4 && Math.min(lu, lv) > 1.1) {
      if (up > 0.9) return sewn(this, P, n, lu, lv, coat, { wide: 3.4, high: 3.4, flat: true, of: room === 'thrums.tollroad' ? [['felt', 0x4c6a4c], ['felt', 0x587552], ['weave', 0x4a6656]] : [['weave', 0x586070], ['weave', 0x6a6a70], ['felt', 0x5f5a66]] });
      if (up > 0.25 && roof.test(tex)) { const k = [DYE.madder, DYE.indigo, DYE.bottle, DYE.plum][Math.floor(hash(Math.floor(at.x / 11), Math.floor(at.z / 11), 5) * 4)]; return sewn(this, P, n, lu, lv, coat, { wide: 2.6, high: 1.7, flat: true, of: [['shingle', dim(k, 1.35)], ['shingle', dim(k, 1.1)], ['shingle', dim(k, 1.6)]] }); }
      if (Math.abs(up) < 0.6 && !wood.test(tex)) return sewn(this, P, n, lu, lv, coat, { wide: room === 'thrums.heap' ? 3.3 : 2.6, high: room === 'thrums.heap' ? 2.2 : 1.9, of: cloths(at), seam: tex === 'timbered' ? 0x241a16 : undefined, gap: tex === 'timbered' ? 0.12 : 0.05 });
      if (Math.abs(up) < 0.6 && lu * lv > 14) return sewn(this, P, n, lu, lv, coat, { wide: 3, high: 2.4, of: [['weave', DYE.bottle], ['folded', DYE.indigo], ['weave', DYE.indigo], ['folded', DYE.bottle], ['awning', DYE.sky]] });
    }
    if (tex === 'mossfelt') return quad.call(this, a, b, c, d, { ...coat, tex: resheet('felt'), tint: 0x4c6a4c }, uv);
    // Mats and small floors keep out of the way of whoever stands on them.
    if (up > 0.9 && !wood.test(tex)) return quad.call(this, a, b, c, d, { ...coat, tex: resheet(tex), tint: hex(into(tint, rgb(0x6a4a58), 0.6).map((v) => v * 0.8)) }, uv);
    const w = wood.test(tex) ? hex(full(into(tint, rgb(0x5a3a30), 0.3), 1.2).map((v) => v * 0.82)) : hex(full(tint, 1.2));
    return quad.call(this, a, b, c, d, { ...coat, tex: resheet(tex), tint: w }, uv);
  };

/* ---- light and air ---- */
let baked = 0;
if (look !== 'now') {
  // The Heap has no light of its own but one lamp. Both dresses get day that comes down the chute
  // the rags come down; where there is haze it spreads to the walls, where there is none it stays on what lies under it.
  const bake = Light.prototype.bake, box = new T.Box3(new T.Vector3(-59, -115, -39), new T.Vector3(-33, -85, -13));
  Light.prototype.bake = function (at, n, to, rays) {
    bake.call(this, at, n, to, rays);
    if (!box.containsPoint(at)) return to;
    const high = Math.min(1, Math.max(0, (at.y + 114) / 24)), k = soft ? (0.8 + 0.2 * n.y) * (0.75 + 0.75 * high) : (0.45 + 0.55 * Math.max(0, n.y)) * (0.4 + 0.6 * high);
    baked++;
    return to.multiplyScalar(1.3).add(new T.Color(0.62 * k, 0.54 * k, 0.42 * k));
  };
  const all = new Set(Object.values(palettes));
  for (const p of all) {
    if (p.vista) p.vista = soft ? [p.vista[0] * 0.3, p.vista[1] * 0.36] : [p.vista[0] * 2.2, p.vista[1] * 2.2];
    if (loud) p.faded = 0;
  }
  const dress = soft
    ? {
        thrumsRag: { fog: 0xe6cc98, fogNear: 6, fogFar: 90, vista: [9, 165], out: { fog: 0xf0d49c, far: 0xf2dcac }, ground: 0x7a6a5c, ambient: 0xa4b2c0, shadow: 0x221f24, sun: 0xffd8a4, sunPower: 3.6 },
        thrumsRoad: { fog: 0xe0ca92, skyTop: 0xa9b0a0, skyLow: 0xf6e2ae, far: 0xe8d6a2, vista: [10, 320], ground: 0x928460, ambient: 0xa4bcb4, sun: 0xffd896, sunPower: 3.2 },
        selvageSun: { vista: [9, 300], fog: 0xe6cb94, skyLow: 0xf6deaa, ambient: 0xa6b6c8, ground: 0x8c795c, sunPower: 3 },
      }
    : {
        thrumsRag: { fog: 0x43333c, fogNear: 60, fogFar: 900, vista: [160, 2600], ground: 0x9a8b80, ambient: 0xc9c6c4, shadow: 0x1d141c, sun: 0xffefcc, sunPower: 3.4, grade: 0.6 },
        thrumsRoad: { fog: 0xc7cba0, skyTop: 0x6b9db0, skyLow: 0xf6e0a4, cloud: 0xfff2cc, vista: [34, 950], ground: 0x8c8c78, ambient: 0xb4c8d0, shadow: 0x18202a, sun: 0xffe6a8, sunPower: 3, grade: 0.6, low: { y: -10, color: 0x7ba08c, thickness: 0.4, soften: 60 } },
        selvageSun: { fog: 0xd8c8a4, skyTop: 0x6b98b8, skyLow: 0xf6dfae, cloud: 0xfff0d0, vista: [34, 950], ground: 0x8a7c70, ambient: 0xb4c2d6, shadow: 0x1c1c2a, sun: 0xffe0a4, sunPower: 3, grade: 0.6 },
      };
  for (const [k, v] of Object.entries(dress)) Object.assign(palettes[k], v);
  // The grade is one material inside look/post.ts: caught as it goes by.
  const draw = g.renderer.render;
  let caught = false;
  g.renderer.render = function (scene, cam) {
    const mat = !caught && scene.children[0]?.material;
    if (mat?.uniforms?.family) {
      caught = true;
      const was = mat.fragmentShader;
      mat.fragmentShader = soft
        ? was.replace('mix(.06, .72, smoothstep(.2, .92, kin))', 'mix(.06, .6, smoothstep(.2, .92, kin))').replace('* .3 + c * .7;', '* .34 + c * .66;')
        : was.replace('mix(.06, .72, smoothstep(.2, .92, kin))', 'mix(0., .14, smoothstep(.2, .92, kin))').replace('* .3 + c * .7;', '* .55 + c * .45;\n      c = mix(vec3(lum(c)), c, 1.12);');
      if (mat.fragmentShader === was) console.warn('looks.js: look/post.ts has changed, so the grade was left as it is');
      mat.needsUpdate = true;
    }
    return draw.call(this, scene, cam);
  };
}
/** The far view was made before this script came: its corners are repainted where they stand. */
const seen = new Set();
function repaintFar() {
  g.world.outside?.group?.traverse((o) => {
    const c = o.geometry?.attributes?.color;
    if (!c || seen.has(c)) return;
    seen.add(c);
    for (let i = 0; i < c.count; i++) {
      const v = [c.getX(i), c.getY(i), c.getZ(i)], w = soft ? into(v, family.map((x) => x ** 2.2), 0.4) : into(full(v, 0.8), [0.2, 0.28, 0.36], 0.3).map((x) => Math.max(0, x));
      c.setXYZ(i, ...w);
    }
    c.needsUpdate = true;
  });
}

/* ---- the views ---- */
const VIEWS = {
  heap: ['thrums.heap', , [5.2, 4.8, 4.4], [12, 2, -1.4]],
  top: ['thrums.heap', , [-0.6, 9.6, -3.6], [12, 6, 0.3]],
  foot: ['thrums.heap', , [9.8, 0.4, -4.4], [-1, 8, 0]],
  road: ['thrums.tollroad', , [-4, 4.4, -4], [38, 10, -2]],
  gate: ['selvage.town', 'th-gate'],
  town: ['selvage.town', 'th-gate', [-9.4, 5.2, -7.4], [0, 6, -12]],
};
g.ui.overlay = undefined; // the little map
g.world.works.done.clear();
const d = await drive({ stitches: 'running', events: [], budget: 3000 }), { p, w } = d, out = [];
g.drawing = false; // only when a picture is taken
for (const name of (q.get('views') ?? 'heap,road,town').split(',')) {
  const [id, door, at, to] = VIEWS[name];
  if (!w.here || w.here.id !== id) {
    if (!(await d.start(id, door))) { console.warn('looks.js: ' + name + ': ' + d.failed.at(-1)); continue; }
    await d.wait(1.1);
    for (let i = 0; i < 40 && g.director?.on; i++) { g.director.skip(); await d.wait(0.4); }
  }
  if (at) {
    const a = w.here.p(...at), b = w.here.p(...to);
    p.place(a, Math.atan2(b.x - a.x, b.z - a.z));
    g.rigging.reset(g);
    await d.wait(1);
  }
  // Neighbours and the far view are raised in quiet moments, and only for a camera that looks at them: a few looks, with time to work after each.
  const count = () => { let n = 0; g.scene.traverseVisible((o) => o.isMesh && (n += (o.geometry.index?.count ?? 0) / 3)); return n; };
  for (let i = 0, same = 0, was = 0; i < 60 && (same < 6 || !g.world.outside); i++) {
    g.draw();
    for (let j = 0; j < 400 && (j < 25 || !g.world.idle); j++) {
      g.world.work(20);
      if (j % 5 === 0) await new Promise((done) => setTimeout(done));
    }
    g.run(1 / 30);
    const n = count();
    same = Math.abs(n - was) < 500 ? same + 1 : 0;
    was = n;
  }
  await d.wait(4); // the air takes its time to settle after all that
  if (!g.world.outside) console.warn('looks.js: ' + name + ' has no far view yet');
  if (look !== 'now') repaintFar();
  g.draw();
  // What it costs: everything standing in the scene, in thousands of triangles.
  const tris = count();
  out.push({ name, room: id, tris: Math.round(tris / 1000), note: p.pos.clone().sub(w.here.p(0, 0, 0)).toArray().map((v) => v.toFixed(1)).join(), url: g.renderer.domElement.toDataURL('image/jpeg', 0.95) });
}
if (look !== 'now' && !baked) console.warn('looks.js: the Heap has moved, or is made elsewhere: it has no light from its chute');
return JSON.stringify(out);
