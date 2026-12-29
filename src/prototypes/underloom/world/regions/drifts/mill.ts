/**
 * What every room of the Drifts is part of: one carding mill, indoors, on one grid of iron columns. A column that goes through a ceiling
 * comes up through the next floor in the same place, because all of them ask the same question here in world metres.
 *
 *   land       the lint: a ground made from one height function, so that everything can ask how deep it lies
 *   track      a trodden way through it, flattened into the ground, and `rags` on poles beside it
 *   columns    the grid, for whatever part of it a room holds
 *   glazing    trusses and panes over a hall. Panes are solid, so the sun comes in only where one is missing
 *   windows    tall panes in a brick wall, lint pressed against the glass
 *   gallery    an iron walkway with what holds it: brackets to a wall, rods to the roof, or legs
 */
import type { Coat, Kit, Mason, P } from '../../kits/line';
import { beam, chance, deco, dist, mix, mixP, shade, tau, tube, turned } from '../../kits/line';
import * as c from '../../kits/common';
import * as k from '../../kits/drifts';

export { c, k };
export type { Coat, Kit, Mason, P };
export { beam, chance, deco, dist, mix, mixP, shade, tau, tube, turned };

/** The wind has stopped for good, and two metres of lint have come down out of every hall. */
export const after = (r: Kit) => r.flag('#carder');

export const iron: Coat = { tex: 'iron', tint: 0x7d7886, solid: 'metal' };
export const dark: Coat = { tex: 'iron', tint: 0x5c5866, solid: 'metal' };
/** What stands out in the weather has lost its black. */
export const pale: Coat = { tex: 'iron', tint: 0x8d8894, solid: 'metal' };
export const boards: Coat = { tex: 'plank', tint: 0x9d8f88, solid: 'wood' };
export const old: Coat = { tex: 'plank', tint: 0x857a7c, solid: 'wood', foot: 0.25 };
/** Brick with lint on every course. */
export const wall: Coat = { ...k.brick, tint: 0xb79f94, foot: 0.35 };

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Rounded hump at (x,z): `w` along its yaw, `d` across. 0 outside, 1 on top. */
export const hump = (x: number, z: number, cx: number, cz: number, w: number, d: number, yaw = 0) => {
  const dx = x - cx,
    dz = z - cz,
    s = Math.sin(yaw),
    q = Math.cos(yaw),
    u = (dx * q - dz * s) / (w / 2),
    v = (dx * s + dz * q) / (d / 2),
    t = 1 - u * u - v * v;
  return t > 0 ? t * t * (3 - 2 * t) : 0;
};
/** Slow unevenness about -1..1, the same in every room it runs through: takes room space, looks in world space. */
export const swell = (r: Kit) => {
  const [X, , Z] = r.plan.at!;
  return (x: number, z: number, size = 13) => {
    const a = (x + X) / size,
      b = (z + Z) / size;
    return (Math.sin(a * 1.9 + Math.sin(b * 1.3) * 1.4) + Math.sin(b * 2.3 + Math.sin(a * 0.9 + 2) * 1.7) + 0.5 * Math.sin((a + b) * 3.7)) / 2.5;
  };
};

/** The floor goes on under the walls, as far as the room's invisible sides (world/hull.ts): nobody slips down between the two. */
export function skirt(m: Mason, r: Kit) {
  for (const s of [-1, 1]) {
    m.clip(s * (r.w / 2 - 0.72), -0.42, 0, 0.56, 0.4, r.d - 0.9);
    m.clip(0, -0.42, s * (r.d / 2 - 0.72), r.w - 0.9, 0.4, 0.56);
  }
}

/* ---------- wind, cold and warmth ---------- */
/** Somewhere to get warm: animals come to it, and thread softens. */
export const warmth = (m: Mason, x: number, y: number, z: number, size = 5) => m.zone('trigger', x, y, z, size, 2.6, size, { id: 'warm' });
/** Cold air through the whole room, `force` 0..1. */
export const chill = (m: Mason, r: Kit, force: number) => m.zone('cold', 0, 0, 0, r.w, r.h, r.d, { force });

/* ---------- ways ---------- */
export interface Track {
  pts: P[];
  wide: number;
  /** Metres from it, how high it lies there, and how far along. */
  at(x: number, z: number): { off: number; y: number; along: number };
}
/** A trodden way through these points (y counts). */
export function track(pts: P[], wide = 2.2): Track {
  const fine = c.spline(pts, pts.length * 5);
  return {
    pts: fine,
    wide,
    at(x, z) {
      let off = Infinity,
        y = 0,
        far = 0,
        run = 0;
      for (let i = 1; i < fine.length; i++) {
        const [a, b] = [fine[i - 1], fine[i]],
          dx = b[0] - a[0],
          dz = b[2] - a[2],
          l = dx * dx + dz * dz,
          t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l)) : 0,
          q = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t);
        if (q < off) (off = q), (y = mix(a[1], b[1], t)), (far = run + Math.sqrt(l) * t);
        run += Math.sqrt(l);
      }
      return { off, y, along: far };
    },
  };
}
/** Press ways into a ground. `soft` is how far a way's banks reach. */
export function pressed(y: (x: number, z: number) => number, ways: Track[], soft = 3.4) {
  return (x: number, z: number) => {
    let h = y(x, z);
    for (const w of ways) {
      const q = w.at(x, z);
      if (q.off < w.wide / 2 + soft) h = mix(q.y, h, smooth(w.wide / 2, w.wide / 2 + soft, q.off));
    }
    return h;
  };
}

/* ---------- the ground ---------- */
export type Ground = (x: number, z: number) => number;
/** Where feet go. Hardly another colour: it is the hollow, the prints and the flags that say so. */
export const TROD: Coat = { ...k.path, tint: 0xeceaf4 };
export interface LandOptions {
  /** Cell size, metres. */
  step?: number;
  /** From, to: default the whole room, inside its walls. */
  x?: [number, number];
  z?: [number, number];
  /** Coat of a cell, by its middle. Default lint, trodden on the ways. Return null to leave it out. */
  coat?: (x: number, z: number, y: number) => Coat | null;
  ways?: Track[];
  /** For each way, how many metres of it to leave out at its start and at its end: where it comes from under something, out of another, or on to a swept floor. */
  late?: [number, number][];
  /** Where it lies thinner than this, the floor shows. */
  bare?: number;
  /** The hill it is part of, where it dips under another sheet: it takes the light as that does. Default itself. */
  hill?: Ground;
}
/** One sheet of lint. A quad a cell, folded along its shorter diagonal. Gives back how high it really lies, between its corners too. */
export function land(m: Mason, r: Kit, y: Ground, o: LandOptions = {}): Ground {
  const [x0, x1] = o.x ?? [-r.w / 2 + 0.55, r.w / 2 - 0.55],
    [z0, z1] = o.z ?? [-r.d / 2 + 0.55, r.d / 2 - 0.55],
    s = o.step ?? 2.2,
    nx = Math.max(1, Math.round((x1 - x0) / s)),
    nz = Math.max(1, Math.round((z1 - z0) / s)),
    rows: P[][] = Array.from({ length: nz + 1 }, (_, j) =>
      Array.from({ length: nx + 1 }, (_, i): P => {
        const x = mix(x0, x1, i / nx),
          z = mix(z0, z1, j / nz);
        const h = y(x, z);
        return [x, h < (o.bare ?? 0) ? Math.min(h, -0.2) : h, z];
      }),
    ),
    uv = (p: P, size: number): [number, number] => [p[0] / size, -p[2] / size];
  // Every corner faces the way the hill does there, or a drift looks like crumpled paper.
  const face = rows.map((row, j) =>
    row.map((at, i): P => {
      if (o.hill) {
        const x = (o.hill(at[0] - 1, at[2]) - o.hill(at[0] + 1, at[2])) / 2,
          z = (o.hill(at[0], at[2] - 1) - o.hill(at[0], at[2] + 1)) / 2,
          l = Math.hypot(x, 1, z);
        return [x / l, 1 / l, z / l];
      }
      const [w, e] = [row[Math.max(0, i - 1)], row[Math.min(nx, i + 1)]],
        [n, f] = [rows[Math.max(0, j - 1)][i], rows[Math.min(nz, j + 1)][i]],
        x = -(e[1] - w[1]) / (e[0] - w[0]),
        z = -(f[1] - n[1]) / (f[2] - n[2]),
        l = Math.hypot(x, 1, z);
      return [x / l, 1 / l, z / l];
    }),
  );
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = rows[j + 1][i],
        b = rows[j + 1][i + 1],
        e = rows[j][i + 1],
        g = rows[j][i],
        mx = (a[0] + b[0]) / 2,
        mz = (a[2] + g[2]) / 2,
        my = (a[1] + b[1] + e[1] + g[1]) / 4,
        coat = o.coat ? o.coat(mx, mz, my) : k.floor;
      if (!coat || Math.max(a[1], b[1], e[1], g[1]) < 0) continue;
      const size = coat.tex === 'trodden' ? 3 : 4,
        N = [face[j + 1][i], face[j + 1][i + 1], face[j][i + 1], face[j][i]],
        turn = Math.abs(a[1] - e[1]) > Math.abs(b[1] - g[1]),
        q: P[] = turn ? [b, e, g, a] : [a, b, e, g];
      m.quad(q[0], q[1], q[2], q[3], { cell: 99, ...coat }, q.map((p) => uv(p, size)), { nor: turn ? [N[1], N[2], N[3], N[0]] : N });
    }
  // As high as the drawn ground really is there, between its corners too.
  const top: Ground = (x, z) => {
    const u = Math.min(nx - 1e-6, Math.max(0, ((x - x0) / (x1 - x0)) * nx)),
      v = Math.min(nz - 1e-6, Math.max(0, ((z - z0) / (z1 - z0)) * nz)),
      [i, j] = [Math.floor(u), Math.floor(v)],
      [p, q] = [u - i, v - j],
      [a, b, e, g] = [rows[j + 1][i][1], rows[j + 1][i + 1][1], rows[j][i + 1][1], rows[j][i][1]];
    if (Math.abs(a - e) <= Math.abs(b - g)) return p + q < 1 ? g + (e - g) * p + (a - g) * q : b + (a - b) * (1 - p) + (e - b) * (1 - q);
    return p > q ? g + (e - g) * p + (b - e) * q : g + (a - g) * q + (b - a) * p;
  };
  (o.ways ?? []).forEach((w, i) => trail(m, w, top, [x0, x1, z0, z1], o.late?.[i]));
  return top;
}
/** Between the Field and the Walk the wall is out for ten metres and the lint runs through: how high it lies on the line between the two, `v` from the middle of it. Trodden down where one goes, banked up against what still stands. */
export const breach = (v: number) => 0.1 + 1.15 * smooth(1.9, 5.2, Math.abs(v));
/** The last half metre of a sheet, from its edge at `x` to the room's own at `edge`, where the next room's begins. */
export function lip(m: Mason, top: Ground, x: number, edge: number, z: number, y: number, wide = 10) {
  const n = 20,
    // It begins a little under the sheet, so that no crack shows between the two.
    from = x + Math.sign(x - edge) * 0.4,
    at = (i: number, out: boolean): P => {
      const v = (i / n - 0.5) * wide;
      return out ? [edge, y + breach(v), z + v] : [from, top(from, z + v) - 0.03, z + v];
    },
    face = (p: P): P => {
      const s = (breach(p[2] - z - 0.5) - breach(p[2] - z + 0.5)) / Math.hypot(1, 0.5);
      return [0, Math.sqrt(1 - s * s), s];
    },
    lay = (...q: [P, P, P, P]) => m.quad(...q, { ...k.floor, cell: 99 }, q.map((p) => [p[0] / 4, -p[2] / 4]), { nor: q.map(face) });
  for (let i = 0; i < n; i++) {
    const [a, b, e, g] = [at(i, false), at(i + 1, false), at(i + 1, true), at(i, true)];
    if (edge > x) lay(a, b, e, g);
    else lay(g, e, b, a);
  }
}
/** Trodden lint along a track, laid on what `top` says is the ground. It wanders in width, as feet do, and its edges go under, or it would lie there like a patch. */
export function trail(m: Mason, w: Track, top: Ground, [x0, x1, z0, z1]: number[], [late, early] = [0, 0]) {
  const lines: P[][] = [],
    /** As the hill faces, over a couple of metres. */
    face = (p: P): P => {
      const g = 2,
        at = (x: number, z: number) => top(Math.min(x1, Math.max(x0, x)), Math.min(z1, Math.max(z0, z))),
        x = (at(p[0] - g, p[2]) - at(p[0] + g, p[2])) / (2 * g),
        z = (at(p[0], p[2] - g) - at(p[0], p[2] + g)) / (2 * g),
        l = Math.hypot(x, 1, z);
      return [x / l, 1 / l, z / l];
    };
  let run = 0;
  const end = w.pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - w.pts[i - 1][0], p[2] - w.pts[i - 1][2]) : 0), 0) - early;
  for (let j = 1; j < w.pts.length; j++) {
    const [a, b] = [w.pts[j - 1], w.pts[j]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      n = Math.max(1, Math.round(l / 0.75)),
      [sx, sz] = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
    for (let i = j === 1 ? 0 : 1; i <= n; i++) {
      const p = mixP(a, b, i / n),
        s = run + (l * i) / n,
        // It begins and ends as a point.
        half = (0.62 + 0.14 * Math.sin(s * 1.9) + 0.1 * Math.sin(s * 0.7 + 2)) * (late || early ? Math.min(1, 0.1 + (s - late) / 3, 0.1 + (end - s) / 2) : 1),
        off = 0.2 * Math.sin(s * 0.5);
      if (s < late || s > end) continue;
      lines.push([-0.62, 0, 0.62].map((e): P => {
        const x = Math.min(x1, Math.max(x0, p[0] + sx * (off + e * half))),
          z = Math.min(z1, Math.max(z0, p[2] + sz * (off + e * half)));
        return [x, top(x, z) + (e ? -0.04 : 0.07), z];
      }));
    }
    run += l;
  }
  const uv = (p: P): [number, number] => [p[0] / 3, -p[2] / 3];
  for (let i = 1; i < lines.length; i++)
    for (let e = 0; e < 2; e++) {
      const q = [lines[i - 1][e], lines[i][e], lines[i][e + 1], lines[i - 1][e + 1]] as P[];
      m.quad(q[0], q[1], q[2], q[3], { ...TROD, cell: 99, solid: false }, q.map(uv), { nor: q.map(face) });
    }
}

/* ---------- what holds it up ---------- */
const SILL = 0.012,
  GRID = 8,
  FIRST = 4;
/** Where the mill's columns stand in this room, in its own space. `every` 2 takes every other one, the taller halls' way. */
export function grid(r: Kit, every = 1, inset = 1.4): [number, number][] {
  const [X, , Z] = r.plan.at!,
    out: [number, number][] = [],
    g = GRID * every;
  for (let x = Math.ceil((X - r.w / 2 - FIRST) / g) * g + FIRST; x < X + r.w / 2; x += g)
    for (let z = Math.ceil((Z - r.d / 2 - FIRST) / g) * g + FIRST; z < Z + r.d / 2; z += g)
      if (Math.abs(x - X) < r.w / 2 - inset && Math.abs(z - Z) < r.d / 2 - inset) out.push([x - X, z - Z]);
  return out;
}
/** Cast iron, from `y` up to `top`, where its head spreads to carry a girder. */
export function column(m: Mason, x: number, y: number, z: number, top: number, o: { r?: number; foot?: boolean; broken?: boolean } = {}) {
  const R = o.r ?? 0.36,
    h = top - y,
    n = Math.max(2, Math.min(5, Math.round(h / 6)));
  turned(m, x, y, z, Array.from({ length: n + 1 }, (_, i): [number, number] => [((h - 1.1) * i) / n, R * (1 - 0.14 * (i / n))]), 8, { ...iron, foot: 0.3 }, { caps: false });
  // Snapped off, with lint on the stump.
  if (o.broken) return void turned(m, x, y + h - 1.15, z, [[0, R * 0.9], [0.5, R * 0.8], [0.62, R * 1.3], [0.86, R * 0.9], [0.95, 0.02]], 8, { ...k.floor, solid: false }, { caps: false });
  if (o.foot) turned(m, x, y, z, [[0, R * 1.9], [0.35, R * 1.8], [0.55, R * 1.1]], 8, iron, { caps: false });
  turned(m, x, y + h - 1.15, z, [[0, R * 0.9], [0.12, R * 1.25], [0.24, R * 0.95], [0.8, R * 1.7], [1.15, R * 2.3]], 8, deco(iron), { caps: false });
}
/** All of them. `y` says where the ground is, so that they come up out of it. `skip` leaves some out. */
export function columns(m: Mason, r: Kit, y: number | Ground, top: number | Ground, o: { every?: number; r?: number; skip?: (x: number, z: number) => boolean; foot?: boolean; broken?: (x: number, z: number) => boolean } = {}) {
  for (const [x, z] of grid(r, o.every ?? 1)) {
    if (o.skip?.(x, z)) continue;
    column(m, x, Math.max(0, typeof y === 'number' ? y : y(x, z) - 1.2), z, typeof top === 'number' ? top : top(x, z), { r: o.r, foot: o.foot ?? typeof y === 'number', broken: o.broken?.(x, z) });
  }
}
/** A lattice girder from a to b, `h` deep, hanging below its line. */
export function girder(m: Mason, a: P, b: P, h = 1.3, o: { every?: number; coat?: Coat } = {}) {
  const coat = deco(o.coat ?? dark),
    dn = (p: P, q: number): P => [p[0], p[1] - q, p[2]],
    n = Math.max(2, Math.round(dist(a, b) / (o.every ?? 2.2)));
  beam(m, dn(a, 0.09), dn(b, 0.09), 0.26, 0.18, coat);
  beam(m, dn(a, h - 0.09), dn(b, h - 0.09), 0.26, 0.18, coat);
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, i / n),
      q = mixP(a, b, (i + 1) / n);
    beam(m, dn(i % 2 ? q : p, 0.12), dn(i % 2 ? p : q, h - 0.12), 0.09, 0.09, coat, 'ns');
  }
}
/**
 * Trusses and glass over a hall, in saw-teeth that run east and west. `y` is the height of the girders' tops, `rise` how high a tooth
 * stands above it. `missing(x,z)`: is the pane over there gone? Panes stop the light and the hero; gaps don't. `bones(x,z)`: does the truss
 * over there still stand?
 */
export function glazing(m: Mason, r: Kit, o: { y: number; rise: number; missing?: (x: number, z: number) => boolean; bones?: (x: number, z: number) => boolean; every?: number; bay?: number; tint?: number; level?: number; x?: [number, number] }) {
  const { y, rise } = o,
    [X, , Z] = r.plan.at!,
    g = GRID * (o.every ?? 2),
    [x0, x1] = o.x ?? [-r.w / 2 + 0.5, r.w / 2 - 0.5],
    cuts = (lo: number, hi: number, at: number, by: number) => {
      const out = [lo];
      for (let v = Math.ceil((lo + at - FIRST + 0.1) / by) * by + FIRST - at; v < hi - 0.1; v += by) out.push(v);
      return [...out, hi];
    },
    zs = cuts(-r.d / 2 + 0.5, r.d / 2 - 0.5, Z, g),
    xs = cuts(x0, x1, X, o.bay ?? 8),
    glass: Coat = { tex: 'daypane', tint: o.tint ?? 0xdcd8ec, glow: o.level ?? 0.72, solid: 'metal', cell: 99 };
  for (let j = 1; j < zs.length; j++) {
    const [a, b] = [zs[j - 1], zs[j]],
      // The glass faces north, the way a mill's does; the back of the tooth is boarded.
      up = mix(a, b, 0.3);
    const stands = xs.slice(1).map((q, i) => !o.bones || o.bones((xs[i] + q) / 2, (a + b) / 2)),
      behind = j > 1 && xs.slice(1).map((q, i) => !o.bones || o.bones((xs[i] + q) / 2, (zs[j - 2] + a) / 2));
    for (let i = 1; i < xs.length; i++) {
      const [p, q] = [xs[i - 1], xs[i]],
        n = Math.max(1, Math.round((q - p) / 4));
      if (behind && (stands[i - 1] || behind[i - 1])) {
        girder(m, [p, y, a], [q, y, a], 1.3, { every: 4, coat: o.bones ? pale : dark });
        // Out of doors there is lint along it.
        if (o.bones) m.box((p + q) / 2, y - 0.02, a, q - p, 0.14, 0.3, { ...k.floor, solid: false, cell: 3 }, 'bew');
      }
      if (!stands[i - 1]) continue;
      if (!o.missing?.((p + q) / 2, (a + up) / 2)) m.quad([p, y, a], [q, y, a], [q, y + rise, up], [p, y + rise, up], glass, [[0, 0], [n, 0], [n, 1.4], [0, 1.4]]);
      if (!o.missing?.((p + q) / 2, (up + b) / 2)) m.quad([p, y + rise, up], [q, y + rise, up], [q, y, b], [p, y, b], { tex: 'plank', tint: 0x7a7480, solid: 'wood', cell: 5 });
      const bone = deco(o.bones ? pale : dark);
      for (const e of i === 1 || !stands[i - 2] ? [p, q] : [q]) {
        beam(m, [e, y - 0.1, a], [e, y + rise - 0.1, up], 0.16, 0.24, bone);
        beam(m, [e, y + rise - 0.1, up], [e, y - 0.1, b], 0.16, 0.24, bone);
        beam(m, [e, y - 0.12, a], [e, y - 0.12, b], 0.14, 0.2, bone);
      }
      beam(m, [p, y + rise - 0.05, up], [q, y + rise - 0.05, up], 0.2, 0.26, bone);
      if (o.bones) m.box((p + q) / 2, y + rise + 0.06, up, q - p, 0.12, 0.26, { ...k.floor, solid: false, cell: 3 }, 'bew');
    }
    if (o.bones) continue;
    // Close the ends of the tooth.
    m.tri([x0, y, b], [x0, y, a], [x0, y + rise, up], { ...wall, cell: 6 });
    m.tri([x1, y, a], [x1, y, b], [x1, y + rise, up], { ...wall, cell: 6 });
  }
}
/** Where the pane has to be missing for the sun to fall on (x,y,z), with the palette's sun. */
export const paneFor = (x: number, y: number, z: number, roof: number): [number, number] => {
  const t = (roof - y) / 0.6;
  return [x - 0.45 * t, z + 0.5 * t];
};

/* ---------- the red thread ---------- */
/** Wool torn from the wheel in the First Field. It has gone in under every door on the way down, and it ends where everything does. */
export const thread = (m: Mason, pts: P[], R = 0.055, n = pts.length * 4) => tube(m, c.spline(pts, n), R, deco({ tex: 'twist', tint: 0xc8301e }), { n: 4, caps: false });
/** The same, wound on a drum that lies along x with its middle at 0. */
export const wound = (m: Mason, R: number, long: number, turns: number) =>
  tube(m, Array.from({ length: Math.round(turns * 14) + 1 }, (_, i): P => {
    const a = (i / 14) * tau,
      x = (i / (turns * 14) - 0.5) * long + 0.12 * Math.sin(i * 1.7);
    return [x, Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05)];
  }), 0.1, deco({ tex: 'twist', tint: 0xc8301e }), { n: 4, caps: false });

/* ---------- walls ---------- */
export type Side = 'n' | 's' | 'e' | 'w';
/** Run in a frame where x goes along that wall (left to right as you face it), z = 0 is its face, and +z comes into the room. */
export function along(m: Mason, r: Kit, side: Side, build: (long: number) => void) {
  const yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    deep = (side === 'n' || side === 's' ? r.d : r.w) / 2 - 0.6;
  m.at(-Math.sin(yaw) * deep, 0, -Math.cos(yaw) * deep, yaw, () => build((side === 'n' || side === 's' ? r.w : r.d) / 2 - 0.6));
}
/** How far along the wall (in `along`'s x) a room-space point is. */
export const onWall = (side: Side, x: number, z: number) => (side === 'n' ? x : side === 's' ? -x : side === 'e' ? z : -z);
export interface PaneOptions {
  /** 0..1 how much day is behind it. */
  lit?: number;
  tint?: number;
  /** 0..1 how far up the glass the lint outside has come. */
  packed?: number;
  /** Metres it lights. */
  reach?: number;
  sill?: boolean;
}
/** A tall mill window in `along`'s frame, bottom middle at (x,y): brick reveals, stone sill, panes. */
export function pane(m: Mason, x: number, y: number, w: number, h: number, o: PaneOptions = {}) {
  const lit = o.lit ?? 0.8,
    tint = o.tint ?? 0xdcd8ee,
    n = Math.max(1, Math.round(h / (w * 1.1))),
    q = o.packed ?? 0,
    rim = deco({ ...wall, tint: 0xa58c82 });
  m.quad([x - w / 2, y, 0.03], [x + w / 2, y, 0.03], [x + w / 2, y + h, 0.03], [x - w / 2, y + h, 0.03], { tex: 'daypane', tint, glow: lit, solid: false, cell: 3 }, [[0, 0], [1, 0], [1, n], [0, n]]);
  // The drift outside, pressed up against it.
  // The day gets through the top of it a little, and not at all through the rest.
  if (q > 0) {
    const bits = w > 4 ? 6 : 3,
      up = (t: number) => h * Math.min(0.97, q * (0.9 + 0.13 * Math.sin(t * 4.2 + x * 1.3 + y) + 0.05 * Math.sin(t * 11 + x)));
    for (let i = 0; i < bits; i++) {
      const [s, t] = [i / bits, (i + 1) / bits],
        [u, v] = [x - w / 2 + s * w, x - w / 2 + t * w],
        mid = (e: number) => y + Math.max(0, up(e) - 1.4);
      m.quad([u, y, 0.045], [v, y, 0.045], [v, mid(t), 0.045], [u, mid(s), 0.045], { ...k.floor, tint: 0x9298c4, solid: false, cell: 99, glow: 0.16 });
      m.quad([u, mid(s), 0.045], [v, mid(t), 0.045], [v, y + up(t), 0.045], [u, y + up(s), 0.045], { ...k.floor, solid: false, cell: 99 }, undefined, { glow: [0.16, 0.16, lit * 0.75, lit * 0.75], tint: [0x9298c4, 0x9298c4, shade(tint, 0.9), shade(tint, 0.9)] });
    }
  }
  for (const s of [-1, 1]) m.box(x + s * (w / 2 + 0.16), y - 0.1, 0.09, 0.32, h + 0.4, 0.18, rim, 'nb');
  m.box(x, y + h, 0.11, w + 0.9, 0.5, 0.22, rim, 'n');
  if (o.sill ?? true) m.box(x, y - 0.32, 0.22, w + 0.7, 0.3, 0.44, { ...rim, solid: 'stone', tint: 0xc4b4ac }, 'n');
  if (o.reach) m.lamp(x, y + h * 0.55, 1.6, tint, o.reach, lit * 1.7);
}
/** The sun out of a west window, lying on the floor at `y`: the window from `lo` to `hi` over that, leant over the way the light goes. */
export function sunlit(m: Mason, wallX: number, z: number, w: number, y: number, lo: number, hi: number, tint = 0xffcf90, glow = 0.42) {
  const at = (s: number, up: number): P => [wallX + 0.75 * up, y + 0.02, z + (s * w) / 2 - 0.83 * up];
  for (const s of [-0.52, 0.52]) {
    const q = [s - 0.42, s + 0.42];
    for (let i = 0; i < 3; i++) {
      const [a, b] = [lo + ((hi - lo) * i) / 3 + 0.08, lo + ((hi - lo) * (i + 1)) / 3 - 0.08];
      m.quad(at(q[1], a), at(q[1], b), at(q[0], b), at(q[0], a), { ...boards, tint, glow, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 0.4], [0, 0.4]]);
    }
  }
}
/** A low sun's light on a floor, once there is no lint in the air: long, two panes wide, and gone at its far end. From, to; `w` across. */
export function dusk(m: Mason, a: [number, number], b: [number, number], w: number, y: number, tint = 0xffc27a, glow = 0.85) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long],
    n = Math.max(3, Math.round(long / 1.6)),
    at = (t: number, s: number): P => [a[0] + ux * long * t - uz * s * w, y + 0.024, a[1] + uz * long * t + ux * s * w];
  for (const [s0, s1] of [[-0.5, -0.05], [0.05, 0.5]] as const)
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [(i + 0.04) / n, (i + 0.96) / n],
        p = [at(t0, s0), at(t1, s0), at(t1, s1), at(t0, s1)],
        g = (t: number) => glow * (1 - t) ** 0.8;
      m.quad(p[3], p[2], p[1], p[0], { ...boards, tint, solid: false, cell: 99 }, [[0, 0.4], [1, 0.4], [1, 0], [0, 0]], { glow: [g(t0), g(t1), g(t1), g(t0)] });
    }
}
/** A row of them along a wall, on the bays between columns, leaving doors alone. `from`, `to`, `skip` in room space along that wall. */
export function windows(m: Mason, r: Kit, side: Side, y: number, w: number, h: number, o: PaneOptions & { from?: number; to?: number; every?: number; skip?: (u: number) => boolean } = {}) {
  const [X, , Z] = r.plan.at!,
    at = side === 'n' || side === 's' ? X : Z,
    flip = side === 's' || side === 'w' ? -1 : 1,
    by = GRID * (o.every ?? 1);
  along(m, r, side, (long) => {
    for (let v = Math.ceil((at - long - FIRST - GRID / 2) / by) * by + FIRST + GRID / 2; v < at + long; v += by) {
      const u = (v - at) * flip;
      if (Math.abs(u) > long - w / 2 - 0.6 || (o.from !== undefined && v - at < o.from) || (o.to !== undefined && v - at > o.to) || o.skip?.(v - at)) continue;
      if (Object.values(r.doors).some((d) => d.face === side && Math.abs(onWall(side, d.at[0], d.at[2]) - u) < (w + d.wide) / 2 + 0.5 && d.at[1] < y + h + 1 && d.at[1] + d.high > y - 1)) continue;
      pane(m, u, y, w, h, o);
    }
  });
}
/** A hole in a wall, in room space along it: from, to, bottom, top. */
type Gap = [a: number, b: number, lo: number, hi: number];
export interface RuinOptions {
  /** How high it still stands, by room-space place along it. */
  top: (v: number) => number;
  /** Window holes you can see and shoot through, one to a bay. */
  hole?: { y: number; w: number; h: number; every?: number; skip?: (v: number) => boolean };
  coat?: Coat;
  /** Lint along its top. */
  wool?: number;
  /** How uneven its top is from strip to strip, metres. Left out: 1.5. */
  rough?: number;
  /** Shorter runs of brick where the wall has crumbled down to the drift. */
  crumble?: (x: number) => boolean;
  /** How far the piers stand up over it. A row that all do so is a castle: below 0 the wall is what one sees. Left out: 0.6. */
  piers?: number;
}
/** A wall of the mill whose roof has gone: piers on the column grid, real holes where the windows were, a ragged top with wool on it. */
/** What lies on top of a wall, from x - w/2 to x + w/2: a pillow of it, that hangs over a little on both sides. */
function pillow(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number) {
  k.soft(m, x, z, w + 0.2, d + 0.3, 4, 4, (u, v) => y + (h * 0.55 + 0.12) * (1 - u ** 8) * (1 - v ** 4) - 0.12, k.floor);
}
export function ruin(m: Mason, r: Kit, side: Side, o: RuinOptions) {
  const [X, , Z] = r.plan.at!,
    ns = side === 'n' || side === 's',
    at = ns ? X : Z,
    flip = side === 's' || side === 'w' ? -1 : 1,
    coat = o.coat ?? wall,
    stone: Coat = { ...coat, tint: 0xd9ccc8, foot: 0 },
    rnd = chance(m, at, r.w, flip + (ns ? 5 : 9));
  along(m, r, side, (long) => {
    // The corners belong to the north and south walls.
    const END = long + (ns ? 0.6 : 0),
      gaps: Gap[] = Object.values(r.doors)
        .filter((d) => d.face === side)
        .map((d) => {
          const u = onWall(side, d.at[0], d.at[2]);
          return [u - d.wide / 2, u + d.wide / 2, d.at[1] + SILL, d.at[1] + d.high];
        });
    const lines: number[] = [];
    for (let v = Math.ceil((at - END - FIRST) / GRID) * GRID + FIRST; v < at + END; v += GRID) lines.push((v - at) * flip);
    lines.sort((a, b) => a - b);
    const { hole } = o;
    if (hole)
      for (let i = 1; i < lines.length; i++) {
        const c = (lines[i - 1] + lines[i]) / 2,
          bay = Math.round((c * flip + at - FIRST - GRID / 2) / GRID);
        if (bay % (hole.every ?? 1) || hole.skip?.(c * flip) || Math.abs(c) > long - hole.w / 2 - 0.5) continue;
        const [a, b] = [c - hole.w / 2, c + hole.w / 2];
        if (gaps.some((g) => g[0] < b + 0.6 && g[1] > a - 0.6 && g[2] < hole.y + hole.h + 1 && g[3] > hole.y - 1)) continue;
        gaps.push([a, b, hole.y, hole.y + hole.h]);
        // Its sill, and what is left of its frame.
        const top = Math.min(o.top(c * flip), hole.y + hole.h);
        if (top < hole.y + 1) continue;
        m.box(c, hole.y - 0.3, -0.12, hole.w + 0.7, 0.32, 1.1, stone, 'b');
        for (const s of [-1, 1]) if (rnd() < 0.75) m.box(c + (s * hole.w) / 6, hole.y, -0.3, 0.12, (top - hole.y) * (0.45 + rnd() * 0.55), 0.12, deco(dark), 'tb');
        for (let y = hole.y + 2.2; y < top - 0.6; y += 2.2) if (rnd() < 0.6) m.box(c, y, -0.3, hole.w, 0.1, 0.1, deco(dark), 'ew');
      }
    // Cut into upright strips, a couple to a bay, each with its own broken top.
    const cuts = [-END, END, ...lines.filter((v) => Math.abs(v) < END), ...gaps.flatMap((g) => [g[0], g[1]])].filter((v) => Math.abs(v) <= END).sort((a, b) => a - b),
      fine: number[] = [cuts[0]];
    for (const v of cuts) {
      const p = fine.at(-1)!;
      if (v - p < 0.02) continue;
      if (v - p > 5 && o.crumble?.((p + v) * flip / 2)) {
        for (let j = 1; j < 5; j++) fine.push(p + (v - p) * (j - 0.28 + 0.56 * rnd()) / 5);
      } else if (v - p > 2.6) fine.push(p + (v - p) * (0.35 + 0.3 * rnd()));
      fine.push(v);
    }
    // What stands of each strip, bottom to top. Between two of them only the difference has a face.
    const parts: [number, number][][] = [];
    for (let i = 1; i < fine.length; i++) {
      const [a, b] = [fine[i - 1], fine[i]],
        c = (a + b) / 2,
        cut = gaps.filter((g) => g[0] < c && g[1] > c).sort((p, q) => p[2] - q[2]),
        most = Math.min(r.h, o.top(c * flip)),
        top = most >= r.h - 0.1 ? r.h : Math.max(1, most + (rnd() - 0.5) * (o.rough ?? 1.5)),
        mine: [number, number][] = [];
      let y = 0;
      for (const g of [...cut, [a, b, top, top] as Gap]) {
        const hi = Math.min(g[2], top);
        if (hi > y + 0.005) {
          m.box(c, y, -0.3, b - a, hi - y, 0.6, coat, 'ew' + (y > 0 ? '' : 'b') + (hi >= r.h ? 't' : ''));
          mine.push([y, hi]);
        }
        y = Math.max(y, g[3]);
        if (y >= top) break;
      }
      if (o.wool && top < r.h && y <= top + 0.01) pillow(m, c, top, -0.3, b - a, 0.6, o.wool * (0.6 + 0.8 * rnd()));
      parts.push(mine);
    }
    // Nothing breaks off in battlements: beside each step there is a lower one, a few courses of it.
    if (o.rough !== 0)
      for (let i = 1; i < parts.length; i++) {
        const [p, q] = [parts[i - 1].at(-1)?.[1] ?? 0, parts[i].at(-1)?.[1] ?? 0],
          [d, x, s] = [Math.abs(p - q), fine[i], p > q ? 1 : -1],
          wide = Math.min(1.1, (s > 0 ? fine[i + 1] - x : x - fine[i - 1]) * 0.47);
        if (d < 0.3 || d > 2.4 || wide < 0.3 || Math.max(p, q) >= r.h - 0.1 || gaps.some((g) => g[0] < x + 1.2 && g[1] > x - 1.2 && g[3] > Math.min(p, q) - 0.2)) continue;
        const lo = Math.min(p, q),
          k = 0.35 + ((i * 7) % 5) * 0.09;
        m.box(x + (s * wide) / 2, lo, -0.3, wide, d * k, 0.6, coat, 'b' + (s > 0 ? 'w' : 'e'));
      }
    parts.forEach((mine, i) => {
      for (const [x, other, way] of [[fine[i], parts[i - 1] ?? [], -1], [fine[i + 1], parts[i + 1] ?? [], 1]] as const) {
        if ((i === 0 && way < 0) || (i === parts.length - 1 && way > 0)) continue;
        let left = mine;
        for (const [lo, hi] of other) left = left.flatMap(([p, q]): [number, number][] => (hi <= p || lo >= q ? [[p, q]] : [...(lo > p + 0.01 ? [[p, lo] as [number, number]] : []), ...(hi < q - 0.01 ? [[hi, q] as [number, number]] : [])]));
        for (const [p, q] of left) m.quad([x, p, way > 0 ? 0 : -0.6], [x, p, way > 0 ? -0.6 : 0], [x, q, way > 0 ? -0.6 : 0], [x, q, way > 0 ? 0 : -0.6], coat);
      }
    });
    // Piers, where the girders came down on it.
    for (const v of lines) {
      if (Math.abs(v) > long - 0.4 || gaps.some((g) => g[0] < v + 0.7 && g[1] > v - 0.7)) continue;
      const top = Math.min(r.h - 0.5, o.top(v * flip) + (o.piers ?? 0.6) + rnd() * 1.6);
      m.box(v, 0, 0.12, 1.2, top, 0.88, { ...coat, tint: shade((coat.tint as number) ?? 0xb79f94, 1.06) }, 'bn');
      m.box(v, top, 0, 1.4, 0.3, 1.18, stone, 'b');
      if (o.wool) pillow(m, v, top + 0.3, 0, 1.4, 1.18, o.wool);
    }
  });
}
/** A wooden surround for a doorway, so that it can be found from across a hall, and a lamp to say so. */
export function portal(m: Mason, r: Kit, id: string, o: { lamp?: boolean | number; tint?: number; deep?: number } = {}) {
  const d = r.doors[id],
    deep = o.deep ?? 0.6,
    coat = deco({ ...old, tint: o.tint ?? 0x8f7f7a });
  m.at(d.at[0] + Math.sin(d.yaw) * deep, d.at[1], d.at[2] + Math.cos(d.yaw) * deep, d.yaw, () => {
    for (const s of [-1, 1]) m.box(s * (d.wide / 2 + 0.2), 0, 0.1, 0.4, d.high + 0.1, 0.24, coat, 'n');
    m.box(0, d.high, 0.12, d.wide + 1.1, 0.42, 0.3, coat, 'n');
    if (o.lamp ?? true) k.light(m, r, d.wide / 2 + 0.75, d.high - 0.35, 0.05, { kind: 'wall', yaw: 0, reach: typeof o.lamp === 'number' ? o.lamp : 10, size: 0.9, power: 2 });
  });
}

/* ---------- ways through the air ---------- */
/** Two iron rails on posts, from a to b: stops the hero, costs little. */
export function rail(m: Mason, a: P, b: P, h = 0.95) {
  const n = Math.max(1, Math.round(dist(a, b) / 2.4)),
    up = (p: P, y: number): P => [p[0], p[1] + y, p[2]],
    c0: Coat = { tex: 'iron', tint: 0x6a6674, cell: 6 };
  beam(m, up(a, h), up(b, h), 0.08, 0.07, { ...c0, solid: 'metal' }, 'ns');
  beam(m, up(a, h * 0.5), up(b, h * 0.5), 0.05, 0.05, { ...c0, solid: 'metal' }, 'ns');
  for (let i = 0; i <= n; i++) {
    const p = mixP(a, b, i / n);
    m.box(p[0], p[1], p[2], 0.07, h + (i % 3 ? 0 : 0.12), 0.07, deco(c0), 'b');
  }
}
export interface GalleryOptions {
  /** 'rod' hangs it from `roof`, 'left' and 'right' are brackets into the wall on that side as you walk a to b, 'post' stands it on legs. */
  hold?: 'rod' | 'left' | 'right' | 'post';
  roof?: number;
  floor?: Ground;
  /** Which sides have a rail, as you walk a to b. */
  rail?: '' | 'l' | 'r' | 'lr';
  /** Where the boards have gone: from, to, in metres along it. */
  gaps?: [number, number][];
  /** Where the rail stops for a stair: from, to, and on which side (default both). */
  open?: [number, number, ('l' | 'r')?][];
  lint?: boolean;
}
/** An iron walkway with boards, from a to b (its middle, at walking height), `w` wide. */
export function gallery(m: Mason, a: P, b: P, w: number, o: GalleryOptions = {}) {
  const long = dist(a, b),
    flat = Math.hypot(b[0] - a[0], b[2] - a[2]),
    // To the right as you walk.
    side: P = [-(b[2] - a[2]) / flat, 0, (b[0] - a[0]) / flat],
    at = (t: number, s = 0, dy = 0): P => {
      const p = mixP(a, b, t / long);
      return [p[0] + side[0] * s, p[1] + dy, p[2] + side[2] * s];
    },
    bits: [number, number][] = [],
    deck: Coat = { ...old, tint: 0x9c8f8e, foot: 0, cell: 3 },
    rnd = chance(m, ...a);
  let from = 0;
  for (const [g0, g1] of [...(o.gaps ?? []), [long, long] as [number, number]]) {
    if (g0 > from + 0.1) bits.push([from, g0]);
    from = g1;
  }
  for (const [s, e] of bits) {
    beam(m, at(s, 0, -0.07), at(e, 0, -0.07), w, 0.14, deck);
    // Hung in two plate girders: a floor has a side to it. A hair short of the boards, or their ends would flicker.
    for (const q of [-1, 1]) beam(m, at(s + 0.008, (q * (w + 0.02)) / 2, -0.298), at(e - 0.008, (q * (w + 0.02)) / 2, -0.298), 0.1, 0.62, deco(dark));
    for (const [name, q] of [['l', -1], ['r', 1]] as const) if (o.rail?.includes(name)) {
      let u = s + 0.1;
      for (const [g0, g1] of [...(o.open ?? []).filter((g) => (g[2] ?? name) === name && g[0] < e && g[1] > s), [e - 0.1, e] as [number, number]]) {
        if (g0 - u > 0.5) rail(m, at(u, q * (w / 2 - 0.08)), at(g0, q * (w / 2 - 0.08)));
        u = Math.max(u, g1);
      }
    }
    const n = Math.max(1, Math.round((e - s) / 4));
    for (let i = 0; i <= n; i++) {
      const t = mix(s + 0.3, e - 0.3, i / n);
      if (o.hold === 'left' || o.hold === 'right') {
        const q = o.hold === 'left' ? -1 : 1;
        beam(m, at(t, (-q * w) / 2.4, -0.2), at(t, q * (w / 2 + 0.2), -1.7), 0.12, 0.14, deco(dark));
        beam(m, at(t, (-q * w) / 2.2, -0.2), at(t, q * (w / 2 + 0.2), -0.2), 0.12, 0.14, deco(dark));
      } else if (o.hold === 'rod') {
        for (const q of [-1, 1]) {
          const p = at(t, (q * w) / 2);
          m.bar([p[0], p[1] - 0.1, p[2]], [p[0], o.roof ?? a[1] + 6, p[2]], 0.035, deco(dark), 4);
        }
      } else if (o.hold === 'post') {
        const y = (p: P) => Math.max(0, (o.floor?.(p[0], p[2]) ?? 0) - 0.4);
        for (const q of [-1, 1]) {
          const p = at(t, (q * w) / 2.2);
          if (p[1] - y(p) > 0.4) m.bar([p[0], y(p) + 0.03, p[2]], [p[0], p[1] - 0.14, p[2]], 0.09, dark, 5);
        }
        if (i < n && rnd() < 0.7) {
          const p = at(t),
            q = at(mix(s + 0.3, e - 0.3, (i + 1) / n));
          if (p[1] - y(p) > 2) beam(m, [p[0], y(p) + 0.4, p[2]], [q[0], q[1] - 0.2, q[2]], 0.06, 0.1, deco(dark));
        }
      }
    }
    if (o.lint ?? true) {
      const bitsOf = Math.max(1, Math.round((e - s) / 5));
      for (let i = 0; i < bitsOf; i++) {
        if (rnd() > 0.6) continue;
        const q = (rnd() < 0.5 ? -1 : 1) * (w / 2);
        k.cornice(m, at(mix(s, e, i / bitsOf), q, 0.05), at(mix(s, e, (i + 0.8) / bitsOf), q, 0.05), { h: 0.5 });
      }
    }
  }
}
/** Wooden stairs in iron cheeks, open below, from a (foot) to b (head): middles of their first and last edges. `rail` as you climb. */
export function flight(m: Mason, a: P, b: P, w: number, o: { rail?: '' | 'l' | 'r' | 'lr'; coat?: Coat; floor?: Ground; shoe?: boolean } = {}) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]),
    // A hair short of the floor it leads to, or the two would flicker.
    rise = b[1] - a[1] - 0.012,
    coat = o.coat ?? { ...old, tint: 0x9c8f8e, foot: 0 };
  // The kit's stairs climb along -z.
  m.at(a[0], a[1], a[2], Math.atan2(a[0] - b[0], a[2] - b[2]), () => {
    c.stair(m, 0, 0, 0, w, rise, run, coat, { side: false });
    for (const s of [-1, 1]) beam(m, [(s * w) / 2, 0.02, 0.15], [(s * w) / 2, rise + 0.02, -run + 0.1], 0.1, 0.42, { ...dark });
    m.quad([w / 2, -0.12, 0], [-w / 2, -0.12, 0], [-w / 2, rise - 0.12, -run], [w / 2, rise - 0.12, -run], { tex: 'plank', tint: 0x6a6064, solid: 'wood', cell: 3 });
    for (const [n, s] of [['l', -1], ['r', 1]] as const) if (o.rail?.includes(n)) rail(m, [s * (w / 2 - 0.05), 0.2, -0.2], [s * (w / 2 - 0.05), rise + 0.1, -run]);
    // Its strings stand in iron, on a plate that takes in both of them: or they are two planks stuck in the floor.
    if (o.shoe) {
      const cast = deco({ ...dark, tint: 0x6e6a78, solid: false });
      m.box(0, -0.02, 0.2, w + 0.86, 0.08, 0.72, cast, 'b');
      for (const s of [-1, 1]) {
        m.box((s * w) / 2, 0.05, 0.06, 0.3, 0.36, 0.62, cast, 'b');
        m.box((s * w) / 2, 0.41, 0.06, 0.36, 0.06, 0.68, deco({ ...dark, solid: false }), '');
        for (const z of [-0.02, 0.42]) m.box(s * (w / 2 + 0.29), 0.05, z, 0.11, 0.06, 0.11, deco({ ...dark, solid: false, tint: 0x4a4654 }), 'b');
      }
    }
    // On legs, every five metres.
    if (o.floor)
      for (let t = Math.min(run - 0.2, 5); t < run; t += 5)
        for (const s of [-1, 1]) {
          const h = (rise * t) / run - 0.4,
            X = a[0] + ((b[0] - a[0]) * t) / run,
            Z = a[2] + ((b[2] - a[2]) * t) / run,
            y = Math.max(0, o.floor(X, Z) - 0.5) - a[1];
          if (h - y > 0.6) m.bar([(s * w) / 2, y, -t], [(s * w) / 2, h, -t], 0.08, dark, 5);
        }
  });
}
/** The mouth of the wind main, in a wall's frame: a ring of iron `R` round, bars across, dark behind. */
export function fan(m: Mason, x: number, y: number, R: number, day = 0) {
  tube(m, c.ring(x, y, 0.1, R, { up: true, n: 20 }), 0.4, { ...iron, tint: 0x8d8996 }, { n: 7, caps: false });
  m.poly(Array.from({ length: 16 }, (_, i): P => [x + Math.sin((-i / 16) * tau) * R, y + Math.cos((-i / 16) * tau) * R, 0.05]), { tex: 'plain', tint: day || 0x2a2834, glow: day ? 1 : 0, solid: false, cell: 99 });
  for (let i = -3; i <= 3; i++) {
    const u = (i / 4) * R,
      h = Math.sqrt(R * R - u * u);
    beam(m, [x + u, y - h, 0.34], [x + u, y + h, 0.34], 0.14, 0.2, { ...dark });
  }
}

/** Sheet-iron pipe with a band at every joint. The big one, the wind main, runs through five rooms at one height, y -56 in the world. */
export function duct(m: Mason, pts: P[], R: number) {
  tube(m, pts, R, { tex: 'iron', tint: 0x8d8996, solid: 'metal', cell: 3 }, { n: 9 });
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 5));
    for (let j = 0; j <= n; j++) {
      const p = mixP(a, b, Math.min(0.985, Math.max(0.015, j / n))),
        q = mixP(a, b, Math.min(1, Math.max(0.015, j / n) + 0.02));
      tube(m, [p, q], R * 1.07, deco({ ...dark, tint: 0x787482 }), { n: 9, caps: false });
    }
  }
}

/** The shaft that turned everything: overhead from a to b, wooden pulleys on it, and belts down to whatever they drove (`to`, one a pulley). */
export function lineShaft(m: Mason, a: P, b: P, o: { every?: number; to?: (P | null)[]; roof?: number } = {}) {
  const n = Math.max(1, Math.round(dist(a, b) / (o.every ?? 6))),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  tube(m, [a, b], 0.09, deco({ ...dark, tint: 0x8c8794 }), { n: 6 });
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, (i + 0.5) / n),
      R = 0.55 + (i % 3) * 0.16,
      to = o.to?.[i];
    m.at(p[0], p[1], p[2], yaw, () => c.tilted(m, 0, 0, -0.16, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, R], [0.32, R]], 12, deco({ ...old, tint: 0x7f726e }))));
    if (o.roof) m.bar([p[0], p[1], p[2]], [p[0], o.roof, p[2]], 0.05, deco(dark), 4);
    if (to) for (const s of [-1, 1]) beam(m, [p[0] + Math.cos(yaw) * s * R, p[1], p[2] - Math.sin(yaw) * s * R], [to[0] + Math.cos(yaw) * s * 0.5, to[1], to[2] - Math.sin(yaw) * s * 0.5], 0.22, 0.03, deco({ tex: 'cloth', tint: 0x6a5648, double: true }));
  }
}
/** Rag poles beside a way, always on the same hand as you go out from a warm place. */
export function rags(m: Mason, r: Kit, w: Track, y: Ground, o: { every?: number; off?: number; from?: number; to?: number; lit?: (i: number) => boolean; blow?: number; h?: number } = {}) {
  let run = 0,
    next = o.from ?? 2,
    i = 0;
  for (let j = 1; j < w.pts.length; j++) {
    const [a, b] = [w.pts[j - 1], w.pts[j]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    while (next <= run + l && next < (o.to ?? 1e9)) {
      const p = mixP(a, b, (next - run) / l),
        off = o.off ?? w.wide / 2 + 0.5,
        x = p[0] + ((b[2] - a[2]) / l) * off,
        z = p[2] - ((b[0] - a[0]) / l) * off;
      k.marker(m, r, x, y(x, z) - 0.05, z, o.h ?? 2.7, { lit: o.lit?.(i) ?? false, yaw: o.blow });
      next += o.every ?? 9;
      i++;
    }
    run += l;
  }
}

/** A raised lip on a hollow casting, looking down its axle towards +z. */
export function flange(m: Mason, x: number, y: number, z: number, R: number, depth: number, width: number, coat: Coat, n = 40) {
  c.tilted(m, x, y, z, 0, Math.PI / 2, 0, () => {
    turned(m, 0, 0, 0, [[0, R], [0, R + width], [depth * 0.82, R + width], [depth, R + width * 0.8], [depth, R], [0, R]],
      n, { ...coat, cell: 99, solid: false }, { caps: false });
  });
}
