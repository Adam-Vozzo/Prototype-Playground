/**
 * Four of Swords. A knight carved on his tomb, hands together, and the quiet of a side chapel.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { defineScene, held, keys, onCard, type Kit } from '../../engine/kit';
import { lay, carve, person, POSES, type Place, type Pose } from '../../models/people';
import { stainedGlass } from '../../models/places';
import { sword } from '../../models/regalia';
import { dog } from '../../models/beasts';

const LOOP = 14, DRAWINGS = 112;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z);
const GOLD = 0xe6cb66, PALE = 0xf3e08c, DEEP = 0xb98f3e, DARK = 0x3a2c30;
const WALL = 0xd3c7c6, PANEL = 0xe3dcd8, JOINT = 0xb7a8ab, LINE = 0x3d3040, REVEAL = 0xe9e2dc;
const BACK = -80, GLASS = -112, TOP = 91.7, FRONT = 30, FLOOR = -46;

/** The knight: on his back, head to the right. Only his head and neck come from the library; the rest is carved here, on the card's own lines. */
const PLACE: Place = { at: [-125.5, TOP + 27, -16], rot: lay([1, 0, 0], [0, 1, 0.1]), scale: 1.9 };
const MID = -16, CHEST: V3 = [22, TOP, MID];
interface Dress { skin: number; hair: number; curl: number; coat: number; coatLine: number; skirt: number; fold: number; sleeve: number; sleeveLine: number; hose: number; hoseLine: number; belt: number; stud: number; pillow: number; dot: number; line: number }
const STONE: Dress = { skin: GOLD, hair: 0x7a5630, curl: GOLD, coat: GOLD, coatLine: DEEP, skirt: GOLD, fold: 0x8a6232, sleeve: PALE, sleeveLine: 0x8a6232, hose: GOLD, hoseLine: DEEP, belt: DARK, stud: GOLD, pillow: 0x46343a, dot: GOLD, line: 0x8a6232 };
const LIFE: Dress = { skin: 0xf0b088, hair: 0x6e3a24, curl: 0xa8623a, coat: 0xd23a30, coatLine: 0x8a2230, skirt: 0xd23a30, fold: 0x7c1f30, sleeve: 0x6cbbd8, sleeveLine: 0x2f6f96, hose: 0x8a6aa0, hoseLine: 0x5c4478, belt: DARK, stud: 0xf6d860, pillow: 0x46343a, dot: GOLD, line: 0xa8604c };

/** Where a scene point shows on the card. */
const seen = (x: number, y: number, z: number): P2 => { const q = 760 / (760 - z); return [x * q, 183 + (y - 183) * q]; };
const near = (p: P2, L: readonly P2[], w: number) => {
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b] = [L[i], L[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < w) return true;
  }
  return false;
};
/** Smith's lines on the sleeve: folds at the elbow, the seam. */
const SLEEVE: readonly (readonly P2[])[] = [[[22, 110], [31, 111.5]], [[25, 108], [32, 107]], [[24, 106.5], [30, 101]], [[17, 102], [14, 96]], [[21, 104], [21.5, 95]]];
/** Curls on the near side of his head: [front, up] of the skull. */
const CURLS: readonly (readonly P2[])[] = [[[3.6, 15.4], [0, 17], [-4, 16], [-6.6, 12.6]], [[1, 12.4], [-2.4, 13], [-4.8, 10.4], [-4.4, 7]], [[-8, 14], [-8.8, 9.6], [-7, 6]], [[-1.4, 8.8], [-3, 5.8], [-2, 3], [-4, 0.4]], [[-6, 4], [-8.4, 1.6], [-6.8, -1.4]]];

/** One figure, in stone or in life: the same cuts, other colours. */
function knight(k: Kit, n: string, D: Dress): void {
  const POSE: Pose = { ...POSES.stand, armL: [0, 0, 0], armR: [0, 0, 0], head: [-2, 0, 0] };
  k.pivot(n, {});
  // His body is carved here: what the library would make for it is left out.
  const bare: Kit = Object.create(k, { clay: { value: (name: string, o: Parameters<Kit['clay']>[1], draw: Parameters<Kit['clay']>[2]) => (BARE.some((p) => name === `${n}.h.${p}`) ? k.pivot(name, o) : k.clay(name, o, draw)) } });
  person(bare, `${n}.h`, POSE, { ...PLACE, parent: n, group: n, skin: D.skin, face: { mood: 'sleep', brow: D.hair, lips: mix(D.skin, 0x8a3a30, 0.5) }, hair: { style: 'none', color: D.hair }, legs: { shoe: 'none' }, hands: {} });
  // His hair: long curls combed back from the brow, spread on the cushion.
  const lock = (x: number, y: number, z: number) => (x > 0 && CURLS.some((l) => near([z, y], l, 0.5)) ? D.curl : D.hair);
  k.clay(`${n}.hair`, { parent: `${n}.h.skull`, group: `${n}/hair`, res: 1.5 }, (c) => carve(c,
    [[5.2, 14.4], [5, 16.8], [3, 19.4], [-0.6, 20.8], [-5, 19.8], [-9, 16.4], [-10.6, 11], [-10.4, 3], [-8, -3.4], [-4, -4.6], [-1.6, -1], [-0.4, 3.6], [0.2, 8], [2.6, 11.6]],
    [[0, 20], [4, 19.2], [6.6, 15.6], [7.3, 9], [7.4, 3], [6.4, -3], [3, -4.6], [0, -4.6]], [[0, 5.4], [3.6, 4.8], [5.8, 2.4], [7.3, -1.6], [7.4, -6], [5, -10], [0, -10.6]], lock));

  // Closed lid, brow and mouth, drawn as on the card.
  k.clay(`${n}.marks`, { parent: `${n}.h.skull`, group: n, ink: false, shadow: false, turn: -1, shade: 0, res: 2.6 }, (c) => {
    const line = mix(D.line, DARK, 0.55);
    c.tube([[4.1, 9.2, 5.1], [4.7, 8.5, 4.1], [5.2, 8.7, 3], [5.5, 9.3, 2.1]], [0.34, 0.42, 0.42, 0.3], line);
    c.tube([[1, 3.6, 6.4], [2.6, 3.7, 5.7], [3.5, 3.4, 4.9]], [0.36, 0.36, 0.26], line);
  });
  // Belt, tunic, hose.
  const side = (x: number, a: number, rz: number, top: number, r = 0): V3 => { const h = (top - TOP) / 2 + 3, y = top - h + (h + r) * Math.sin(a); return [x, Math.max(TOP + 0.4, y), MID + (rz + r) * Math.cos(a)]; };
  const A = (u: number) => -0.62 + u * 3.6, P = 8;
  k.clay(`${n}.skirt`, { parent: n, group: n, res: 1, turn: -0.25 }, (c) => c.sheet(facet((u, v) => {
    const i = Math.round(u * P * 3), a = A(u), hem = v ** 0.7;
    return side(-4 - 52 * v + (i % 3 === 2 ? 1.5 * v : 0), a, 20.5 + 4.5 * hem, 132.5 + 4 * hem, i % 3 === 2 ? -2.2 - 1.6 * v : 0.4);
  }, P * 3, 3), 0.8, (u, v, s) => (s < 0 ? mix(D.fold, DARK, 0.5) : Math.floor(u * P * 3) % 3 === 0 ? D.skirt : Math.floor(u * P * 3) % 3 === 1 && v > 0 ? D.fold : D.skirt)));
  k.clay(`${n}.belt`, { parent: n, group: n, res: 1.2 }, (c) => c.sheet(facet((u, v) => side(1.5 - 7 * v, A(u), 22, 134.5, 0.8), 26, 3), 1.4, (u, v) => (Math.floor(v * 3) === 1 && Math.floor(u * 26) % 2 ? D.stud : D.belt)));
  k.clay(`${n}.hose`, { parent: n, group: `${n}/hose`, res: 1 }, (c) => {
    for (const z of [MID - 13, MID + 7]) {
      const f = z > MID;
      c.limb([-58, TOP + 19, z], [-76, TOP + 21, z], 14.6, 13.4, D.hose);
      c.limb([-80, TOP + 20, z], [-98, TOP + 17, z], 13, 13.6, D.hose); c.limb([-98, TOP + 17, z], [-140, TOP + 12, z], 13.6, 7.4, D.hose);
      c.tint(() => { for (const x of [-73, -82]) c.box(x, TOP + 20, z, 2.2, 40, 34, 0, D.hoseLine); if (f) for (let i = 0; i < 4; i++) c.box(-92 - i * 9, TOP + 5, z + 10, 1.4, 12 - i * 1.6, 12, 0, D.hoseLine); });
      c.limb([-140, TOP + 10, z], [-149, TOP + 9, z], 8, 8.6, D.hose); c.limb([-149, TOP + 12, z], [-153, TOP + 34, z], 7.6, 5, D.hose);
    }
  });
  // All that rises when he breathes: coat, sleeve, hands.
  k.pivot(`${n}.chest`, { parent: n, at: CHEST }); k.pivot(`${n}.o`, { parent: `${n}.chest`, at: [-CHEST[0], -CHEST[1], -CHEST[2]] });
  const o = `${n}.o`, crest = (x: number) => { const K = [[-2, 135], [10, 140], [36, 141], [50, 134], [60, 126]]; let i = 0; while (i < K.length - 2 && K[i + 1][0] < x) i++; const t = (x - K[i][0]) / (K[i + 1][0] - K[i][0]); return K[i][1] + (K[i + 1][1] - K[i][1]) * t; };
  k.clay(`${n}.coat`, { parent: o, group: n, res: 1, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const x = -1 + 61 * v; return side(x, A(u), v > 0.9 ? 15 : 23, crest(x)); }, 22, 8), 0.8, (u, v) => { const x = -1 + 61 * v; return x < 16 && u < 0.42 && Math.floor(x / 1.5) % 2 ? D.coatLine : D.coat; }));
  k.clay(`${n}.collar`, { parent: o, group: n, res: 1.3 }, (c) => c.sheet(facet((u, v) => side(55 + 5 * v + 3 * Math.sin(A(u)), A(u), 14.5, 130 - 3 * v, 1), 18, 3), 1.2, (u, v) => (Math.floor(v * 3) === 1 && Math.floor(u * 18) % 2 ? D.stud : D.belt)));
  const ink = (base: number) => (x: number, y: number, z: number) => { const p = seen(x, y, z); return SLEEVE.some((l) => near(p, l, 0.75)) ? D.sleeveLine : base; };
  k.clay(`${n}.arm`, { parent: o, group: `${n}/arm`, res: 1.2, turn: 0.15 }, (c) => {
    c.limb(at(51, 107, 6), at(41, 106, 9), 11.5, 10, D.sleeve);
    c.limb(at(42, 110, 7), at(33, 108, 10), 12, 11, (x, y, z) => { const p = seen(x, y, z); return (Math.floor((p[0] - (p[1] - 110) * 0.12) / 1.7) & 1 ? D.sleeveLine : D.sleeve); });
    c.limb(at(28, 102, 12), at(18, 102, 12), 9.6, 9, ink(D.sleeve));
    c.limb(at(20.5, 104, 12), at(24.5, 135, 0), 9.4, 5.8, (x, y, z) => { const p = seen(x, y, z); return p[0] > 27.2 + (p[1] - 112) * 0.02 && p[1] > 113 && Math.floor(p[1] / 1.9) & 1 ? D.sleeveLine : ink(D.sleeve)(x, y, z); });
    c.limb(at(24.6, 136.4, 0), at(24.8, 138, -1), 6.2, 6.2, D.sleeveLine);
  });
  // Hands together: four fingers and a thumb, a line between each.
  const fingers: readonly (readonly [number, number, number, number, number, number])[] = [[19.9, 149, 20.3, 160.5, 1.15, 0.9], [22.9, 150, 23, 164.6, 1.15, 0.9], [25.9, 150, 25.7, 165.2, 1.15, 0.9], [28.8, 149, 28.4, 161.5, 1.15, 0.9]];
  k.clay(`${n}.palm`, { parent: o, group: `${n}/p`, res: 1.5 }, (c) => { c.limb(at(24.8, 139, -2), at(24.4, 143.5, -3), 4.6, 5, D.skin); c.limb(at(24.4, 143, -3), at(24.3, 150, -4), 5, 4.8, D.skin); });
  k.clay(`${n}.fingers`, { parent: o, group: `${n}/p`, res: 2 }, (c) => {
    for (const [x0, y0, x1, y1, a, b] of fingers) c.limb(at(x0, y0, -2.5), at(x1, y1, -5), a, b, D.skin);
    c.prism([at(19, 147, 0), at(29.6, 147, 0), at(28.6, 159, 0), at(25, 163, 0), at(20, 158.5, 0)].map(([x, y]): P2 => [x, y]), 'z', -5.4, -4.4, D.line);
  });
  k.clay(`${n}.thumb`, { parent: o, group: `${n}/thumb`, res: 1.5 }, (c) => c.tube([at(28, 143, -1.5), at(31, 149.5, -1), at(30.8, 157, -3)], [2.6, 2, 1.3], D.skin));
  k.clay(`${n}.far`, { parent: o, group: `${n}/far`, res: 1.5 }, (c) => { c.limb(at(20, 137, -14), at(19.6, 150, -13), 5.2, 4.6, D.skin); c.limb(at(18.4, 150, -12), at(20.4, 162.5, -10), 2, 1.3, D.skin); c.limb(at(15.4, 143, -13), at(15.6, 153.5, -12), 1.9, 1.2, D.skin); });
}

/** A flat strip of quads between two rows of points. */
const strip = (c: Clay, a: readonly V3[], b: readonly V3[], col: number | ((i: number) => number)) => {
  for (let i = 0; i < a.length - 1; i++) c.sheet(Object.assign((u: number, v: number): V3 => [0, 1, 2].map((d) => (a[i][d] * (1 - u) + a[i + 1][d] * u) * (1 - v) + (b[i][d] * (1 - u) + b[i + 1][d] * u) * v) as unknown as V3, { grid: [1, 1] as const, exact: true }), 1e-7, typeof col === 'number' ? col : col(i));
};
/** Outline of the window opening on the card, from the lower left round to the lower right: half width, foot, spring line, point. */
const lancet = (cx: number, w: number, y0: number, y1: number, y2: number, z: number): V3[] => {
  const L: P2[] = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-w * Math.cos((t * Math.PI) / 2) ** 0.8, y1 + (y2 - y1) * Math.sin((t * Math.PI) / 2) ** 1.15]; });
  return [[-w, y0] as P2, ...L, ...L.slice(0, 8).reverse().map(([x, y]): P2 => [-x, y]), [w, y0] as P2].map(([x, y]) => at(cx + x, y, z));
};

const SHADE: V3 = [0.8, 0.74, 0.78], SUN: V3 = [-0.42, 0.7, 0.578];
/** Front view of a figure as it stands: for each cell of the card its depth and its colour. The light that falls on the stone is cut from the living man. */
const CELL = 0.9, X0 = -104, Y0 = 90, NX = 232, NY = 84;
function front(k: Kit, root: string): { z: Float32Array; col: Int32Array; dim: Uint8Array; kind: Int8Array } {
  const dim = new Uint8Array(NX * NY), kind = new Int8Array(NX * NY).fill(-1), z = new Float32Array(NX * NY).fill(-1e9), col = new Int32Array(NX * NY).fill(-1), by = new Map(k.data.nodes.map((n) => [n.name, n]));
  type M = number[];
  const world = (name: string): { m: M; t: V3; s: number } | undefined => {
    const n = by.get(name)!, up = n.parent ? world(n.parent) : undefined, [ax, ay, az] = (n.rot ?? [0, 0, 0]).map((v) => (v * Math.PI) / 180), [sx, cx, sy, cy, sz, cz] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay), Math.sin(az), Math.cos(az)];
    const m = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx], t: V3 = n.at ?? [0, 0, 0], s = n.scale ?? 1;
    if (!up) return { m, t, s };
    const q: M = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) q.push(up.m[r * 3] * m[c] + up.m[r * 3 + 1] * m[3 + c] + up.m[r * 3 + 2] * m[6 + c]);
    return { m: q, t: [0, 1, 2].map((r) => up.t[r] + up.s * (up.m[r * 3] * t[0] + up.m[r * 3 + 1] * t[1] + up.m[r * 3 + 2] * t[2])) as unknown as V3, s: up.s * s };
  };
  for (const n of k.data.nodes) {
    if (!n.name.startsWith(`${root}.`) || n.mesh < 0) continue;
    const g = k.data.meshes[n.mesh], w = world(n.name)!, f = (w.s * n.unit) / 16, P: number[][] = [], what = PANES.findIndex(([, p]) => p.test(n.name));
    for (let i = 0; i < g.pos.length / 4; i++) {
      const a = g.pos[i * 4] * f, b = g.pos[i * 4 + 1] * f, c = g.pos[i * 4 + 2] * f, d = [0, 1, 2].map((r) => w.m[r * 3] * a + w.m[r * 3 + 1] * b + w.m[r * 3 + 2] * c + w.t[r]), [x, y] = seen(d[0], d[1], d[2]);
      P.push([(x - X0) / CELL - 0.5, (y - Y0) / CELL - 0.5, d[2]]);
    }
    for (let i = 0; i < g.index.length; i += 3) {
      const ia = g.index[i], [A, B, C] = [P[ia], P[g.index[i + 1]], P[g.index[i + 2]]], area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if (area <= 1e-6) continue;
      const c = (g.color[ia * 4] << 16) | (g.color[ia * 4 + 1] << 8) | g.color[ia * 4 + 2];
      const lit = [0, 1, 2].map((v) => { const j = g.index[i + v] * 4, N = [g.normal[j], g.normal[j + 1], g.normal[j + 2]]; return [0, 1, 2].reduce((sum, r) => sum + SUN[r] * (w.m[r * 3] * N[0] + w.m[r * 3 + 1] * N[1] + w.m[r * 3 + 2] * N[2]), 0) / 127; });
      for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); y <= Math.min(NY - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(NX - 1, Math.max(A[0], B[0], C[0])); x++) {
        const u = ((x - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / area, v = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const d = A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]), o = y * NX + x;
        if (d > z[o]) { z[o] = d; col[o] = c; kind[o] = what; dim[o] = lit[0] + u * (lit[1] - lit[0]) + v * (lit[2] - lit[0]) < 0.12 ? 1 : 0; }
      }
    }
  }
  return { z, col, dim, kind };
}
/** Parts of the library body that the carved clothes replace. */
const BARE = ['body.s', 'armL.s', 'armR.s', 'foreL.s', 'foreR.s', 'handL.s', 'handR.s', 'legL.s', 'legR.s', 'shinL.s', 'shinR.s'];
/** Where the lead runs across the larger panes, on the card. */
const LEAD: readonly (readonly P2[])[] = [[[-88, 140], [-76, 96]], [[-44, 140], [-30, 96]], [[-58, 118], [-2, 118]], [[3, 145], [3, 96]], [[33, 126], [37, 94]], [[14, 120], [32, 115]], [[76, 122], [84, 100]]];
/** Drawings in which the light comes in, and goes. */
/** What each pane is made for: its colour, and the parts it fits. */
const PANES: readonly (readonly [number, RegExp])[] = [[LIFE.hair, /hair$/], [LIFE.sleeve, /arm$/], [LIFE.hose, /hose$/], [LIFE.coat, /skirt$|coat$|collar$|belt$/], [LIFE.skin, /./]];
const COME = 36, LEAVE = 16, FIRST = 9, ALIVE = 36;

/**
 * The light of the window on the stone. It is cut into panes like the glass, and its colours are those of the living man: they
 * come out of register, slide across him, and fall into place.
 */
function shine(k: Kit): void {
  const F = front(k, 'q'), OLD = front(k, 'k'), Z = OLD.z.slice(), N = NX * NY, kind = F.kind;
  // Past his edge the depth goes on as it was, so a pane can end anywhere.
  for (let pass = 0; pass < 6; pass++) { const O = Z.slice(); for (let i = 0; i < N; i++) if (O[i] < -1e8) { let s = 0, n = 0; for (const d of [-1, 1, -NX, NX]) if ((O[i + d] ?? -1e9) > -1e8) { s += O[i + d]; n++; } if (n) Z[i] = s / n; } }
  const cell = (a: number, b: number) => { const v = Z[Math.max(0, Math.min(NY - 1, b)) * NX + Math.max(0, Math.min(NX - 1, a))]; return v < -1e8 ? MID : v; };
  const D = Float32Array.from({ length: (NX + 1) * (NY + 1) }, (_, i) => { const x = i % (NX + 1), y = Math.floor(i / (NX + 1)); return (cell(x, y) + cell(x - 1, y) + cell(x, y - 1) + cell(x - 1, y - 1)) / 4; }), depth = (x: number, y: number) => D[y * (NX + 1) + x];
  // Panes: one kind of cloth, up to the next lead.
  // Where the stone is cut or painted dark, it stays dark under the light.
  const mark = Uint8Array.from(OLD.col, (c) => (c >= 0 && ((c >> 8) & 255) < 170 ? 1 : 0));
  const lead = Uint8Array.from(kind, (q, i) => (q >= 0 && ((kind[i + 1] >= 0 && kind[i + 1] !== q) || (kind[i + NX] >= 0 && kind[i + NX] !== q) || LEAD.some((l) => near([X0 + ((i % NX) + 0.5) * CELL, Y0 + (Math.floor(i / NX) + 0.5) * CELL], l, 0.55))) ? 1 : 0));
  const pane = new Int16Array(N).fill(-1), start: number[] = [];
  for (let i = 0; i < N; i++) {
    if (pane[i] >= 0 || kind[i] < 0 || lead[i]) continue;
    const id = start.length, todo = [i]; let sum = 0, n = 0;
    pane[i] = id;
    while (todo.length) { const j = todo.pop()!; sum += j % NX; n++; for (const d of [-1, 1, -NX, NX]) { const q = j + d; if (q >= 0 && q < N && pane[q] < 0 && !lead[q] && kind[q] === kind[i]) { pane[q] = id; todo.push(q); } } }
    start.push(n < 40 ? 9 : sum / n / NX);
  }
  for (let i = 0; i < COME + LEAVE; i++) {
    const t = (i + 1) / COME, go = (i - COME + 1) / LEAVE, back = (1 - Math.min(1, t / 0.94)) ** 1.3, dx = Math.round((i < COME ? -27 * back : 9 * go) / CELL), dy = Math.round((i < COME ? 7 * back : -2 * go) / CELL), fused = i < COME ? t > 0.95 : false;
    const C = new Int32Array(N).fill(-1);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const o = y * NX + x, a = x - dx, b = y - dy, q = b * NX + a;
      if (F.col[o] < 0 || a < 0 || b < 0 || a >= NX || b >= NY || F.col[q] < 0) continue;
      const p = pane[q], from = p < 0 ? a / NX : start[p];
      if (i < COME ? from > t * 2 : from < go * 1.1 - 0.05) continue;
      if (lead[q] && !fused) continue;
      const c = PANES[kind[q]][0];
      C[o] = mark[o] ? mix(c, 0x4a2436, 0.5) : OLD.dim[o] ? mul(c) : c;
    }
    // Rectangles of one colour that lie flat enough, written straight into a mesh: one face each, no ink, no wait.
    const pos: number[] = [], color: number[] = [], normal: number[] = [], index: number[] = [], box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    const flat = (x: number, y: number, w: number, h: number) => {
      const a = depth(x, y), b = depth(x + w, y), e = depth(x, y + h), f = depth(x + w, y + h);
      if (Math.abs(a + f - b - e) > 0.9) return false;
      for (let q = 0; q <= h; q += Math.max(1, h >> 1)) for (let p = 0; p <= w; p++) if (Math.abs((a + ((b - a) * p) / w) * (1 - q / h) + ((e + ((f - e) * p) / w) * q) / h - depth(x + p, y + q)) > 0.45) return false;
      return true;
    };
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const col = C[y * NX + x];
      if (col < 0) continue;
      let w = 1, h = 1;
      while (w < 48 && x + w < NX && C[y * NX + x + w] === col && flat(x, y, w + 1, 1)) w++;
      grow: while (h < 30 && y + h < NY) { for (let p = 0; p < w; p++) if (C[(y + h) * NX + x + p] !== col) break grow; if (!flat(x, y, w, h + 1)) break; h++; }
      for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) C[(y + q) * NX + x + p] = -1;
      const at0 = pos.length / 4;
      for (const [p, q] of [[0, 0], [w, 0], [w, h], [0, h]]) {
        const P = onCard(X0 + (x + p) * CELL, Y0 + (y + q) * CELL, depth(x + p, y + q) + 0.8);
        for (let d = 0; d < 3; d++) { box[d] = Math.min(box[d], P[d] * 4); box[d + 3] = Math.max(box[d + 3], P[d] * 4); pos.push(Math.round(P[d] * 64)); }
        pos.push(0); color.push(col >> 16, (col >> 8) & 255, col & 255, 0); normal.push(0, 0, 127, 0);
      }
      index.push(at0, at0 + 1, at0 + 2, at0, at0 + 2, at0 + 3);
    }
    k.pivot(`light${i}`, { group: 'k', ink: false, shadow: false, turn: -1, shade: 0 });
    const n = k.data.nodes[k.data.nodes.length - 1];
    n.mesh = k.data.meshes.push({ count: index.length / 3, pos: Int16Array.from(pos), color: Uint8Array.from(color), normal: Int8Array.from(normal), index: Uint32Array.from(index), bounds: box }) - 1;
    n.unit = 0.25; k.data.faces += index.length / 3;
  }
}
/** The shade tone, painted. */
const mul = (c: number) => (Math.round((c >> 16) * SHADE[0]) << 16) | (Math.round(((c >> 8) & 255) * SHADE[1]) << 8) | Math.round((c & 255) * SHADE[2]);

const GLOW = [0xd6382e, 0x5ab4d6, 0x6fae4e, 0xf6d860, 0x7c2438, 0xa5929e] as const;
/** Small panes of the window's own colours. */
const glassAt = (x: number, y: number): number => {
  const s = 9.4, i = Math.floor(x / s), j = Math.floor(y / s); let a = 1e9, b = 1e9, c = 0;
  for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const d = Math.hypot((p + 0.2 + 0.6 * hash(p, q, 3)) * s - x, (q + 0.2 + 0.6 * hash(p, q, 4)) * s - y); if (d < a) { b = a; a = d; c = GLOW[[0, 1, 2, 3, 4, 1, 5, 3][Math.floor(hash(p, q, 9) * 8)]]; } else if (d < b) b = d; }
  return b - a < 1.5 ? 0x1d1826 : c;
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0x3a2f3c], [0.4, 0x4a3f4c]] });
    k.light({ dir: SUN, tones: [[0.62, 0.55, 0.62], SHADE, [1, 1, 1]], ink: 0.92, area: { r: 300, at: [0, 150, -30] } });
    k.world({ eye: [0, 183, 760], at: [0, 178, 0], fit: [208, 366], yaw: 12, pitch: [6, 8] });

    // The wall, with a row of windows let into it; the card shows one.
    const wall = lancet(-69.5, 52.5, 198, 380, 470, BACK), glass = lancet(-69.5, 39, 239, 384, 458, GLASS), row = [-300, 0, 300], sill = at(0, 198, BACK)[1];
    const shift = (L: readonly V3[], dx: number, dz = 0) => L.map(([x, y, z]): V3 => [x + dx, y, z + dz]);
    k.clay('wall', { group: 'wall', res: 1 }, (c) => {
      const L = wall[0][0], R = wall[wall.length - 1][0], arch = wall.slice(1, -1);
      c.slab([-700, FLOOR, BACK - 6], [700, sill, BACK], [1, 1, 1], () => WALL);
      [-1, ...row.keys()].forEach((i) => c.slab([i < 0 ? -700 : R + row[i], sill, BACK - 6], [i === row.length - 1 ? 700 : L + row[i + 1], 640, BACK], [1, 1, 1], () => WALL));
      for (const x of row) strip(c, shift(arch, x), shift(arch.map(([X]): V3 => [X, 640, BACK]), x), WALL);
    });
    k.clay('reveal', { group: 'reveal', res: 1 }, (c) => {
      for (const x of row) {
        const G = shift(glass, x), W = shift(wall, x), n = G.length - 1;
        strip(c, G, W, (i) => (i > 8 ? mix(REVEAL, WALL, 0.6) : REVEAL)); strip(c, [G[n], G[0]], [W[n], W[0]], REVEAL);
      }
    });
    // The drawn edge of the opening, and the crease where sill meets side.
    k.clay('edge', { group: 'edge', ink: false, shadow: false, turn: -1, shade: 0, res: 1 }, (c) => {
      const w = 0.45, rim = lancet(-69.5, 53.3, 197.2, 380, 471, BACK);
      for (const x of row) {
        const W = shift(wall, x, 0.4), O = shift(rim, x, 0.4), G = shift(glass, x, 0.5), n = W.length - 1;
        strip(c, O, W, LINE); strip(c, [O[n], O[0]], [W[n], W[0]], LINE);
        for (const [P, Q] of [[G[0], W[0]], [G[n], W[n]]]) strip(c, [[P[0] - w, P[1], P[2] + 0.4], [Q[0] - w, Q[1], Q[2]]], [[P[0] + w, P[1] + w, P[2] + 0.4], [Q[0] + w, Q[1] + w, Q[2]]], LINE);
      }
    });
    const g = at(-69.5, 243, GLASS);
    stainedGlass(k, 'window', { kind: 'saint', frame: 0, at: g, scale: 1.4, glow: 1, group: 'window' });
    k.clay('head', { group: 'window', ink: false, res: 0.9 }, (c) => c.glow(1, () => {
      const L = lancet(-69.5, 41, 372, 384, 462, GLASS - 1).map(([x, y]): P2 => [x, y]), cx = at(-69.5, 0, GLASS - 1)[0], rose = at(0, 412, GLASS - 1)[1];
      c.prism(L, 'z', GLASS - 3, GLASS - 1, (x, y) => {
        const d = Math.hypot(x - cx, y - rose), a = Math.atan2(y - rose, x - cx), petal = 15 + 7 * Math.abs(Math.sin(a * 2));
        if (y < L[0][1] + 4 || Math.abs(d - petal) < 1.6 || Math.abs(d - 7) < 1.3 || (d > 7 && d < petal && Math.abs(Math.sin(a * 2)) < 0.12) || (d > petal && Math.abs(x - cx) < 1.6)) return 0x1d1826;
        return d < 7 ? 0xf6d860 : d < petal ? (Math.floor((a / Math.PI) * 2 + 4) & 1 ? 0xd6382e : 0x5ab4d6) : glassAt(x, y);
      });
    }));

    // Its neighbours are plain, pale glass.
    k.clay('plain', { at: [300, 0, 0], group: 'window', ink: false, res: 0.7 }, (c) => c.glow(1, () => {
      const L = lancet(-69.5, 40, 238, 384, 460, GLASS - 1).map(([x, y]): P2 => [x, y]), cx = at(-69.5, 0, GLASS - 1)[0], foot = L[0][1], rose = at(0, 412, GLASS - 1)[1];
      c.prism(L, 'z', GLASS - 3, GLASS - 1, (x, y) => {
        const r = Math.hypot(x - cx, y - rose), i = Math.floor((x - cx) / 17 + (y - foot) / 25), j = Math.floor((y - foot) / 25 - (x - cx) / 17), u = (x - cx) / 17, v = (y - foot) / 25, e = Math.min(Math.abs(u + v - Math.round(u + v)), Math.abs(v - u - Math.round(v - u)));
        if (Math.abs(x - cx) < 2.4 || Math.abs(y - at(0, 370, GLASS)[1]) < 1.8 || Math.abs(r - 17) < 1.4 || (r > 17 && e < 0.075)) return 0x2b2433;
        return r < 17 ? (r < 7 ? GLOW[3] : GLOW[1]) : [0xb9cdd2, 0xd8d6c8, 0xe6d9a4, 0xc9d6d8, 0xd8d6c8][Math.floor(hash(i, j, 5) * 5)];
      });
    }));
    k.copy('plain2', 'plain', { at: [-300, 0, 0], group: 'window' });

    // The same light on the sill: three rows of panes, one after another.
    const S = (u: number, v: number): V3 => { const n = glass.length - 1, m = (P: V3, Q: V3, t: number) => [0, 1, 2].map((d) => P[d] + (Q[d] - P[d]) * t) as unknown as V3, p = m(m(glass[0], wall[0], v), m(glass[n], wall[n], v), u); return [p[0], p[1] + 0.5, p[2] + 0.4]; };
    const FALL: readonly (readonly [number, number, number, number, number])[] = [[0.12, 0.3, 0.12, 0.5, 1], [0.31, 0.44, 0.12, 0.38, 3], [0.31, 0.44, 0.4, 0.66, 0], [0.12, 0.3, 0.52, 0.86, 3], [0.31, 0.44, 0.68, 0.86, 1], [0.52, 0.64, 0.12, 0.34, 3], [0.65, 0.82, 0.12, 0.58, 0], [0.52, 0.64, 0.36, 0.86, 0], [0.65, 0.82, 0.6, 0.86, 1]];
    for (const i of [0, 1, 2]) k.clay(`sill${i}`, { group: 'sill', ink: false, shadow: false, turn: -1, shade: 0, res: 1 }, (c) => FALL.forEach(([u0, u1, v0, v1, col], j) => {
      if ([0, 0, 1, 1, 1, 0, 2, 1, 2][j] !== i) return;
      const p = (u: number, v: number) => S(u + v * 0.09 + 0.006, v);
      strip(c, [p(u0, v0), p(u1 - 0.012, v0)], [p(u0, v1), p(u1 - 0.012, v1)], mix(GLOW[col], REVEAL, 0.38));
    }));

    // The panel with three swords, points down.
    k.clay('panel', { group: 'panel', res: 1 }, (c) => {
      const a = at(-2, 160, BACK), b = at(104, 344, BACK);
      c.slab([a[0], a[1], BACK], [b[0] + 12, b[1], BACK + 2.4], [1, 1, 1], () => PANEL);
    });
    [15, 46.5, 79].forEach((x, i) => sword(k, `s${i}`, { kind: 'plain', size: 1.34, long: 116, steel: 0xc3d6e0, grip: 0xc9ccd6, shade: 0.7, at: at(x, 326, BACK + 7), rot: lay([0, -1, 0], [0, 0, 1]), group: `s${i}` }));

    // The slender shaft that ends in a carved knob.
    k.clay('shaft', { group: 'shaft', res: 1.4 }, (c) => {
      const [x, y] = at(-14, 198, BACK + 6);
      for (const d of [-3.4, 0, 3.4]) c.slab([x + d - 1.6, y, BACK], [x + d + 1.6, 640, BACK + (d ? 7 : 9)], [1, 1, 1], () => (d ? PANEL : mix(PANEL, 0xffffff, 0.4)));
      c.slab([x - 5, y, BACK], [x + 5, 640, BACK + 5], [1, 1, 1], () => JOINT);
      c.shape([x - 7, y - 15, BACK - 2, x + 7, y + 1, BACK + 14], (X, Y, Z) => Math.max(Math.hypot((X - x) * 1.05, (Y - y + 6.5) * 0.95, Z - BACK - 5) - 6.4, -0), (X, Y) => (Math.abs(((X - x) * 0.5 + (Y - y)) % 4.4) < 1.2 ? JOINT : PANEL));
    });

    for (const x of [-124, 176, 299, -300 + 299 - 123 - 176]) k.copy(`shaft${x}`, 'shaft', { at: [x, 0, 0], group: 'shaft' });

    // The tomb.
    const y = (v: number) => at(0, v, FRONT)[1], x0 = -232, x1 = 136;
    k.clay('tomb', { group: 'tomb', res: 1 }, (c) => {
      const bar = (lo: number, hi: number, z: number, col: number | ((x: number) => number), n = 1) => c.slab([x0 + (FRONT - z), y(lo), BACK], [x1 - (FRONT - z), y(hi), z], [n, 1, 1], typeof col === 'number' ? () => col : col);
      bar(87, 88, FRONT, GOLD);
      bar(81.6, 87, FRONT - 3, (x) => (Math.floor((x + 400) / 2.4) % 2 ? DARK : GOLD), Math.round((x1 - x0) / 2.4));
      bar(80, 81.6, FRONT - 2, GOLD);
      bar(70, 80, FRONT - 12, DARK);
      bar(66, 70, FRONT, GOLD); bar(62.6, 66, FRONT - 5, DARK); bar(55, 62.6, FRONT - 1, GOLD); bar(53.4, 55, FRONT - 3, DARK);
      bar(10, 53.4, FRONT - 4, GOLD); bar(8, 10, FRONT - 6, DARK); bar(-14, 8, FRONT, GOLD); bar(-16, -14, FRONT - 3, DARK); bar(-40, -16, FRONT + 5, GOLD);
    });
    // One sword along its side, cut in the same stone.
    k.clay('long', { group: 'long', res: 1.3, turn: 0 }, (c) => {
      const z = FRONT - 4, cut = (p: P2[], to: number, col: number | ((x: number, y: number) => number)) => c.prism(p.map(([x, v]): P2 => { const q = at(x, v, z); return [q[0], q[1]]; }), 'z', z + 2, z + to + 3, col);
      const mid = at(0, 33.6, z)[1];
      cut([[-97, 33.4], [-91, 37], [61, 38.6], [61, 28.6], [-91, 30]], 2.4, (x, v) => (Math.abs(v - mid) < 0.55 ? DEEP : v > mid ? PALE : v < mid - 2.2 && Math.floor((x + 200) / 1.7) & 1 && x < 60 ? 0x8a6232 : GOLD));
      cut([[59, 41], [63, 41], [63, 26.5], [59, 26.5]], 4, GOLD); cut([[62, 38], [68, 36.6], [68, 30.6], [62, 29]], 3, GOLD);
      cut([[67.4, 48.6], [72.6, 48.6], [72.6, 16.6], [67.4, 16.6]], 5.4, (x) => (x < at(68.6, 0, z)[0] ? DEEP : PALE)); cut([[72, 37], [80, 36.4], [87, 34.6], [87, 32], [80, 30.4], [72, 30]], 4, (x) => (x > at(75, 0, z)[0] && Math.floor(x / 1.8) & 1 ? DEEP : PALE));
      const [px, py] = at(91, 33.3, z);
      c.shape([px - 6, py - 6, z - 1, px + 6, py + 6, z + 5], (x, v, w) => Math.max(Math.hypot(x - px, v - py) - 4.8, Math.abs(w - z - 4) - 2), (x, v) => (Math.hypot(x - px, v - py) < 2.2 ? DEEP : PALE));
    });

    knight(k, 'k', STONE);
    knight(k, 'q', LIFE);
    shine(k);
    k.clay('pillow', { group: 'pillow', res: 1.2, turn: 0 }, (c) => {
      const p = at(83, 100, -14), dots = (x: number, _y: number, z: number) => { const u = (x + z * 0.3) / 6.4, v = (_y + z * 0.5) / 5.2, i = Math.floor(v); return Math.hypot(((u + (i & 1) * 0.5) % 1 + 1) % 1 - 0.5, (v - i - 0.5) * 0.8) < 0.17 ? STONE.dot : STONE.pillow; };
      c.shape([p[0] - 30, TOP, p[2] - 40, p[0] + 30, TOP + 18, p[2] + 40], (X, Y, Z) => { const a = Math.abs(X - p[0]) / 27, b = Math.abs(Z - p[2]) / 36, h = 7.6 * Math.max(0, 1 - Math.max(a, b) ** 4) ** 0.5 + 0.6; return Math.max(Math.max(a, b) * 27 - 27, Math.abs(Y - TOP - 8) - h) * 0.7; }, dots);
      for (const q of [-1, 1]) { c.limb([p[0] + 26, TOP + 8, p[2] + q * 35], [p[0] + 31, TOP + 3, p[2] + q * 38], 1.6, 3, GOLD); }
    });
    dog(k, 'dog', { kind: 'grey', pose: 'lie', coat: GOLD, mark: GOLD, at: [-196, TOP, -10], rot: [0, 16, 0], scale: 0.8, group: 'dog' });
    k.data.nodes.forEach((q) => { if (q.name === 'dog.tail') q.wave = undefined; });

    // Dust in the light.
    k.pivot('beam', { at: [-28, 196, -44], rot: [0, 0, -42] });
    k.particles({ parent: 'beam', count: 34, colors: [0xfff3c4, 0xffe9a0], center: [0, 0, 0], box: [170, 54, 40], velocity: [3, -1, 0], sway: 6, size: 1, twinkle: true });
    k.land({ rect: [-420, BACK, 420, 420], cell: 40, texel: 1, height: () => FLOOR, color: (X, Z) => { const i = Math.floor(X / 52 + 40), j = Math.floor(Z / 46), a = ((X / 52) % 1 + 1) % 1, b = ((Z / 46) % 1 + 1) % 1; return a < 0.03 || b < 0.034 ? 0x8f7f88 : (i + j) & 1 ? 0xb9a9ac : 0xc4b5b5; } });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    
    const d = Math.floor(time * DRAWINGS + 1e-6) - FIRST, alive = d >= COME && d < COME + ALIVE, f = d < COME ? d : d - ALIVE;
    for (let i = 0; i < COME + LEAVE; i++) r.show(`light${i}`, i === f && !alive);
    // On the sill it comes a little sooner, and stays a little longer.
    for (let i = 0; i < 3; i++) { r.show(`sill${i}`, d >= i * 2 - 5 && d < COME + ALIVE + LEAVE - 6 + i * 4); r.move(`sill${i}`, -4 + 9 * Math.max(0, Math.min(1, (d + 5) / (COME + ALIVE + LEAVE))), 0, 0); }
    // One breath.
    const [up] = keys(t, [[0, 0], [0.42, 0], [0.53, 1], [0.57, 1], [0.69, 0]]);
    r.scale('q.chest', 1 + 0.04 * up); r.turn('q.h.head', -2.2 * up, 0, 0);
    r.show('k', !alive); r.show('q', alive);
  },
  audio: { layers: [{ type: 'organ', gain: 0.24 }, { type: 'choir', gain: 0.06 }], events: [{ type: 'bell', gain: 0.16, at: 0.06 }, { type: 'sigh', gain: 0.2, at: 0.56 }] },
});
