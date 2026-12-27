/**
 * What holds things up. Rule one of docs/underloom/world.md §3: show what bears every floor, and both ends of it. Use these before
 * any ornament; each region's kit has its own `bearer` set of coats for them (default: black oak and iron).
 *
 *   upright     0.3-3 m thick, any height   black oak, iron strap every 5 m: sheds, racks, stairs. (The four Posts and the great beams are world/frame.ts, drawn in every room by itself.)
 *   cable       any span                    rope with a shackle and an eye-plate at each end. The ends sit ON what holds them; `yawA/yawB` is the way each plate faces
 *   slung       any w x d                   a deck in a cradle: slings under it, four ropes, one ring, up to `to` (a real point: a beam, a cable)
 *   hanger      any length                  iron rod from a clamp round a beam to a plate under a floor; with a turnbuckle
 *   bracket     0.4-3 m out                 timber knee or iron scroll under a ledge, off a wall facing +z
 *   corbel      0.3-1.5 m out               stepped stone or timber end out of a wall
 *   ledger      any length                  strip along a wall that a floor's joists sit on
 *   joistFloor  any w x d                   boards, joists under them, two bearers under those: a floor with an underside; `cracks` lets light through
 *   trestle     any height                  braced legs from a floor to the ground, for decks and stairs
 *   truss       4-40 m span                 king-post roof truss in timber, or `iron`: thin ties and a ring
 *   girderBeam  any span                    riveted I-beam to walk on, with seats at its ends
 *   castPost    0.2-0.8 m thick             iron column with a bracket head
 *   lashing     round a 0.1-2 m thing       rope turns where two members cross
 *   scaffold    any w x h                   poles, putlogs and braces with a deck at every lift
 *   net         any w x d                   safety net under a drop, tied at its corners (climbable, gives)
 *   underside   any w x d                   the ceiling of a room that is somebody else's floor: joists, boards, lit cracks, a pipe or two
 *
 * See them: tools/underloom/kit-sheet.mjs bearers pieces
 */
import { beam, chance, deco, dist, mixP, pick, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';

export interface Bearer {
  wood: Coat;
  iron: Coat;
  rope: Coat;
}
export const oak: Coat = { tex: 'blackoak', tint: 0x9c8c7c, solid: 'wood', foot: 0 };
export const strap: Coat = { tex: 'girder', tint: 0x9a9086, solid: 'metal', foot: 0 };
export const rope: Coat = { tex: 'twist', tint: 0x9c927a, solid: false };
export const bearer: Bearer = { wood: oak, iron: strap, rope };
const cheap = (c: Coat): Coat => deco({ ...c, solid: false });

/** Middle of its foot at (x,y,z). `level` paints heights on it every ten metres, starting from that at the foot. */
export function upright(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { level?: number; tint?: number; every?: number; faces?: string } = {}) {
  const every = o.every ?? 5,
    c: Coat = { ...oak, tint: o.tint ?? oak.tint, cell: 4 },
    first = o.level === undefined ? every / 2 : every - (((o.level % every) + every) % every);
  m.box(x, y, z, thick, h, thick, c, 'tb');
  const w = thick + 0.12;
  for (let t = first; t < h - 0.3; t += every) {
    m.box(x, y + t - 0.32, z, w, 0.64, w, { ...strap, tint: shade(strap.tint!, 0.95), cell: 99 }, '');
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const s of [-0.32, 0.32]) m.at(x + (nx * w) / 2 + nz * s * thick, y + t, z + (nz * w) / 2 + nx * s * thick, Math.atan2(nx, nz), () => tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, 0.13], [0.07, 0.11]], 6, cheap({ ...strap, tint: shade(strap.tint!, 1.4) }))));
  }
  if (o.level !== undefined) {
    const s = Math.min(2.2, thick * 0.34);
    for (let v = Math.ceil(o.level / 10) * 10; v < o.level + h - s; v += 10)
      for (const [f, yaw] of [['s', 0], ['e', Math.PI / 2], ['n', Math.PI], ['w', -Math.PI / 2]] as const) if ((o.faces ?? 'nsew').includes(f)) numerals(m, x + (Math.sin(yaw) * thick) / 2, y + v - o.level + 0.5, z + (Math.cos(yaw) * thick) / 2, yaw, Math.abs(v), s);
  }
}
/** A number painted on something facing `yaw`, `s` metres tall, its middle bottom at (x,y,z). */
export function numerals(m: Mason, x: number, y: number, z: number, yaw: number, n: number, s: number, tint = 0xe9e2cf) {
  const t = String(Math.round(n)),
    w = s * 0.66;
  m.at(x, y, z, yaw, () =>
    [...t].forEach((d, i) => {
      const X = (i - (t.length - 1) / 2) * w,
        u = +d / 10;
      m.quad([X - w / 2, 0, 0.03], [X + w / 2, 0, 0.03], [X + w / 2, s, 0.03], [X - w / 2, s, 0.03], deco({ tex: 'numeral', tint }), [[u + 0.002, 0], [u + 0.098, 0], [u + 0.098, 1], [u + 0.002, 1]]);
    }),
  );
}
/** Iron plate with an eye in it, on a surface facing `yaw` (or facing down / up with `pitch`), `s` across. */
export function eyePlate(m: Mason, p: P, yaw: number, s = 0.5, o: { pitch?: number; iron?: Coat } = {}) {
  const c = cheap(o.iron ?? strap);
  tilted(m, ...p, yaw, o.pitch ?? 0, 0, () => {
    m.box(0, -s / 2, s * 0.05, s, s, s * 0.1, c, 'n');
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * s * 0.34, b * s * 0.34 - s * 0.06, s * 0.13, s * 0.12, s * 0.12, s * 0.06, { ...c, tint: shade(c.tint!, 1.4) }, 'n');
    m.at(0, 0, s * 0.32, Math.PI / 2, () => tube(m, ring(0, 0, 0, s * 0.2, { up: true, n: 8 }), s * 0.06, { ...c, tint: shade(c.tint!, 1.25) }, { n: 5, caps: false }));
  });
}
/** Rope from a to b, both on real surfaces. Plates face along the rope unless you say; `bare` 'a', 'b' or 'ab' leaves a plate off (it is tied round something). */
export function cable(m: Mason, a: P, b: P, o: { r?: number; sag?: number; hold?: 'cable' | 'pole' | false; tint?: number; coat?: Coat; yawA?: number; yawB?: number; bare?: string; solid?: boolean } = {}) {
  const r = o.r ?? 0.1,
    long = dist(a, b),
    drop = o.sag ?? long * 0.05,
    c = { ...(o.coat ?? rope), ...(o.tint ? { tint: o.tint } : {}) },
    pts = drop ? sag(a, b, drop, Math.max(4, Math.min(16, Math.round(long / 2.5)))) : [a, mixP(a, b, 0.5), b];
  tube(m, pts, r, { ...c, solid: o.solid ? 'cloth' : false, cell: r > 0.5 ? 4 : 99 }, { n: r > 0.5 ? 9 : r > 0.15 ? 7 : 5, hold: o.hold === false ? undefined : (o.hold ?? (r < 0.5 ? 'cable' : undefined)) });
  for (const [p, q, k, yaw] of [[a, b, 'a', o.yawA], [b, a, 'b', o.yawB]] as const) {
    if (o.bare?.includes(k)) lashing(m, p, r * 3, r * 1.1, [q[0] - p[0], 0, q[2] - p[2]]);
    else {
      eyePlate(m, p, yaw ?? Math.atan2(q[0] - p[0], q[2] - p[2]), Math.max(0.3, r * 4.4));
      // The rope's end comes back on itself and is bound.
      const n = pts[k === 'a' ? 1 : pts.length - 2],
        l = dist(p, n),
        f = (t: number) => mixP(p, n, Math.min(0.8, t / l));
      tube(m, [f(r * 5), f(r * 8)], r * 1.5, deco({ tex: 'twist', uv: 0.5, tint: shade(c.tint ?? 0xffffff, 0.7) }), { n: 6 });
    }
  }
}
/** Turns of rope round something `thick` across at p; `along` is the way the thing runs. */
export function lashing(m: Mason, p: P, thick: number, r = 0.06, along: P = [0, 1, 0], o: { turns?: number; tint?: number } = {}) {
  const l = Math.hypot(...along) || 1,
    [ax, ay, az] = [along[0] / l, along[1] / l, along[2] / l],
    yaw = Math.atan2(ax, az),
    pitch = Math.acos(Math.max(-1, Math.min(1, ay))),
    n = o.turns ?? 4;
  tilted(m, ...p, yaw, pitch, 0, () => {
    for (let i = 0; i < n; i++) tube(m, ring(0, (i - (n - 1) / 2) * r * 1.8, 0, thick / 2 + r * 0.6, { n: 9, from: i * 0.4 }), r, deco({ tex: 'twist', uv: 0.4, tint: shade(o.tint ?? rope.tint!, 0.86 + (i % 2) * 0.2) }), { n: 4, caps: false });
  });
}
/** Deck with its top's middle at (x,y,z), carried on slings from one ring that hangs from `to`. */
export function slung(m: Mason, x: number, y: number, z: number, w: number, d: number, to: P, o: { yaw?: number; deck?: (m: Mason) => void; b?: Bearer; ring?: number; r?: number } = {}) {
  const b = o.b ?? bearer,
    up = o.ring ?? Math.min(to[1] - y - 1, Math.max(3, Math.max(w, d) * 0.8)),
    r = o.r ?? 0.055,
    eye: P = [x, y + up, z],
    yaw = o.yaw ?? 0,
    world = (px: number, py: number, pz: number): P => [x + px * Math.cos(yaw) + pz * Math.sin(yaw), y + py, z - px * Math.sin(yaw) + pz * Math.cos(yaw)];
  m.at(x, y, z, yaw, () => {
    if (o.deck) o.deck(m);
    else joistFloor(m, 0, 0, 0, w, d, { b });
    for (const s of [-1, 1]) m.box(s * w * 0.32, -0.62, 0, 0.18, 0.2, d + 0.5, { ...cheap(b.wood), cell: 4 });
  });
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    const p = world(s * w * 0.32, -0.5, f * (d / 2 + 0.2));
    tube(m, [p, eye], r, cheap(b.rope), { n: 5, hold: 'pole' });
    lashing(m, p, 0.26, r * 0.9, [Math.sin(yaw) * f, 0, Math.cos(yaw) * f], { turns: 3, tint: b.rope.tint });
  }
  m.at(...eye, yaw, () => tube(m, ring(0, 0, 0, 0.2, { up: true, n: 9 }), 0.05, cheap({ ...b.iron, tint: shade(b.iron.tint!, 1.2) }), { n: 5, caps: false }));
  cable(m, to, eye, { r: r * 1.7, sag: 0, coat: b.rope, hold: 'pole', bare: 'b' });
}
/** Rod down from the underside of a beam at `a` to a plate at b (straight below, or not). */
export function hanger(m: Mason, a: P, b: P, o: { r?: number; iron?: Coat; clamp?: number; hold?: boolean } = {}) {
  const c = cheap(o.iron ?? strap),
    r = o.r ?? 0.045,
    k = o.clamp ?? 0.5;
  m.bar(a, b, r, c, 5);
  if (o.hold ?? true) m.hold(a, b, 'pole');
  m.box(a[0], a[1] - 0.06, a[2], k, 0.1, k * 0.6, { ...c, tint: shade(c.tint!, 1.25) });
  m.box(b[0], b[1] - 0.04, b[2], k * 0.7, 0.08, k * 0.7, { ...c, tint: shade(c.tint!, 1.25) });
  const p = mixP(a, b, 0.62);
  turned(m, p[0], p[1] - 0.22, p[2], [[0, r * 1.2], [0.05, r * 2.2], [0.4, r * 2.2], [0.45, r * 1.2]], 6, { ...c, tint: shade(c.tint!, 1.35) });
}
/** Under a ledge whose top corner line is at y, against a wall at z facing +z. */
export function bracket(m: Mason, x: number, y: number, z: number, out: number, o: { yaw?: number; iron?: boolean; drop?: number; b?: Bearer; t?: number } = {}) {
  const b = o.b ?? bearer,
    drop = o.drop ?? out * 1.1,
    t = o.t ?? Math.max(0.12, out * 0.12);
  m.at(x, y, z, o.yaw ?? 0, () => {
    if (o.iron) {
      const c = cheap(b.iron);
      m.box(0, -0.08, out / 2, 0.1, 0.08, out, c);
      m.box(0, -drop, 0.04, 0.12, drop, 0.08, c);
      tube(m, spline([[0, -drop + 0.1, 0.08], [0, -drop * 0.7, out * 0.3], [0, -drop * 0.24, out * 0.6], [0, -0.12, out * 0.94]], 7), t * 0.36, c, { n: 5 });
      const q = Math.min(out, drop) * 0.2;
      tube(m, Array.from({ length: 10 }, (_, i): P => [0, -q * 1.7 + Math.cos(i * 0.8) * q * (1 - i * 0.085), out * 0.3 + Math.sin(i * 0.8) * q * (1 - i * 0.085)]), t * 0.24, c, { n: 4 });
    } else {
      const c = { ...b.wood, solid: false as const };
      m.box(0, -drop - 0.12, t / 2, t, drop + 0.12, t, deco(c));
      m.box(0, -t, out / 2, t, t, out, deco(c));
      beam(m, [0, -drop + 0.05, t * 0.6], [0, -t * 0.7, out * 0.86], t * 0.9, t * 0.9, deco(c));
    }
  });
}
/** Out of a wall facing +z; its flat top at y. */
export function corbel(m: Mason, x: number, y: number, z: number, out: number, w: number, coat: Coat, o: { yaw?: number; steps?: number } = {}) {
  const n = o.steps ?? 3;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const k = 1 - i / n,
        h = out * 0.42;
      m.box(0, -h * (i + 1), (out * k) / 2, w * (0.72 + 0.28 * k), h, out * k, { cell: 99, ...coat, foot: 0 }, 'n');
    }
  });
}
export const ledger = (m: Mason, a: P, b: P, o: { h?: number; t?: number; coat?: Coat } = {}) =>
  beam(m, [a[0], a[1] - (o.h ?? 0.24) / 2, a[2]], [b[0], b[1] - (o.h ?? 0.24) / 2, b[2]], o.t ?? 0.16, o.h ?? 0.24, { ...(o.coat ?? oak), cell: 4 });
/** Top middle at (x,y,z); boards run along x, joists along z, bearers along x under them. About 0.6 m deep in all. */
export function joistFloor(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { yaw?: number; top?: Coat; b?: Bearer; every?: number; bearers?: number; cracks?: number; lip?: boolean; over?: number } = {}) {
  const b = o.b ?? bearer,
    top = o.top ?? { tex: 'plank', tint: 0x9a8c7a, solid: 'wood' },
    over = o.over ?? 0.12,
    n = Math.max(2, Math.round(w / (o.every ?? 0.9))),
    r = chance(m, x, y, z, 61),
    wood = { ...b.wood, solid: false as const, cell: 4 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -0.09, 0, w, 0.09, d, { ...top, foot: 0 }, 'b');
    if (o.cracks) {
      m.quad([-w / 2, -0.1, -d / 2], [w / 2, -0.1, -d / 2], [w / 2, -0.1, d / 2], [-w / 2, -0.1, d / 2], { tint: o.cracks, glow: 0.9, solid: false, cell: 99 });
      m.quad([-w / 2, -0.12, -d / 2], [w / 2, -0.12, -d / 2], [w / 2, -0.12, d / 2], [-w / 2, -0.12, d / 2], { tex: 'crackboards', tint: shade(b.wood.tint!, 1.2), solid: false, cell: 4 }, [[0, 0], [w / 3, 0], [w / 3, d / 3], [0, d / 3]]);
    } else m.quad([-w / 2, -0.09, -d / 2], [w / 2, -0.09, -d / 2], [w / 2, -0.09, d / 2], [-w / 2, -0.09, d / 2], { ...top, solid: false, tint: shade(top.tint ?? 0xffffff, 0.8) });
    for (let i = 0; i <= n; i++) m.box((i / n - 0.5) * (w - 0.14), -0.31, 0, 0.11, 0.22, d + over * 2 * (0.7 + r() * 0.6), wood, 't');
    const k = o.bearers ?? 2;
    for (let i = 0; i < k; i++) m.box(0, -0.6, (k > 1 ? i / (k - 1) - 0.5 : 0) * d * 0.72, w + over * 2, 0.29, 0.24, wood);
    if (o.lip ?? true) for (const s of [-1, 1]) m.quad([-w / 2, 0.012, s > 0 ? d / 2 : -d / 2 + 0.08], [w / 2, 0.012, s > 0 ? d / 2 : -d / 2 + 0.08], [w / 2, 0.012, s > 0 ? d / 2 - 0.08 : -d / 2], [-w / 2, 0.012, s > 0 ? d / 2 - 0.08 : -d / 2], deco({ ...top, solid: false, tint: shade(top.tint ?? 0xffffff, 2.4) }));
  });
}
/** Four legs and their braces under something w by d whose underside is at y+h. */
export function trestle(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, o: { yaw?: number; b?: Bearer; t?: number; splay?: number } = {}) {
  const b = o.b ?? bearer,
    t = o.t ?? Math.min(0.4, 0.14 + h * 0.018),
    s = o.splay ?? h * 0.06,
    lifts = Math.max(1, Math.round(h / 3.4)),
    c: Coat = { ...b.wood, cell: 4 },
    thin = { ...c, solid: false as const },
    at = (i: number, j: number, k: number): P => [i * (w / 2 + s * (1 - k)), h * k, j * (d / 2 + s * (1 - k))];
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      beam(m, at(i, j, 0), at(i, j, 1), t, t, c);
      m.box(at(i, j, 0)[0], -0.1, at(i, j, 0)[2], t * 2, 0.16, t * 2, thin, 'b');
    }
    for (let l = 0; l < lifts; l++) {
      const a = l / lifts,
        e = (l + 1) / lifts,
        flip = l % 2 ? -1 : 1;
      for (const j of [-1, 1]) (beam(m, at(-flip, j, a + 0.02), at(flip, j, e - 0.02), t * 0.5, t * 0.6, thin), beam(m, at(-1, j, e), at(1, j, e), t * 0.7, t * 0.8, thin));
      for (const i of [-1, 1]) (beam(m, at(i, -flip, a + 0.02), at(i, flip, e - 0.02), t * 0.5, t * 0.6, thin), beam(m, at(i, -1, e), at(i, 1, e), t * 0.7, t * 0.8, thin));
    }
  });
}
/** Spans along x, its tie beam's top at y (you can walk on that), rising `h`. */
export function truss(m: Mason, x: number, y: number, z: number, span: number, h: number, o: { yaw?: number; iron?: boolean; t?: number; b?: Bearer; solid?: boolean } = {}) {
  const b = o.b ?? bearer,
    t = o.t ?? Math.min(0.7, 0.2 + span * 0.012),
    H = span / 2;
  m.at(x, y, z, o.yaw ?? 0, () => {
    if (o.iron) {
      const c: Coat = { ...b.iron, cell: 4 },
        thin = cheap(b.iron),
        R = Math.min(0.5, h * 0.12);
      for (const s of [-1, 1]) {
        beam(m, [s * H, 0, 0], [0, h, 0], t * 0.5, t, c);
        m.bar([s * H, 0.05, 0], [s * R, h * 0.28, 0], 0.045, thin, 5);
        m.bar([s * H * 0.5, h * 0.5, 0], [s * H * 0.42, h * 0.16, 0], 0.06, thin, 5);
        m.bar([s * H * 0.42, h * 0.16, 0], [0, h * 0.96, 0], 0.035, thin, 4);
        m.box(s * H, -t * 0.5, 0, t * 1.2, t * 1.2, t * 1.2, { ...c, cell: 99 });
      }
      tube(m, ring(0, h * 0.28, 0, R, { up: true, n: 10 }), 0.05, thin, { n: 5, caps: false });
      m.bar([0, h * 0.28 + R, 0], [0, h, 0], 0.045, thin, 5);
      return;
    }
    const c: Coat = { ...b.wood, cell: 4, solid: o.solid === false ? false : (b.wood.solid ?? 'wood') },
      thin = { ...c, solid: false as const };
    beam(m, [-H, -t / 2, 0], [H, -t / 2, 0], t, t, c);
    for (const s of [-1, 1]) {
      beam(m, [s * H * 0.97, 0, 0], [0, h, 0], t * 0.8, t * 0.9, thin);
      beam(m, [s * t * 0.4, h * 0.14, 0], [s * H * 0.5, h * 0.5, 0], t * 0.6, t * 0.6, thin);
      m.box(s * H * 0.94, -t * 1.02, 0, t * 0.3, t * 1.7, t * 1.12, cheap(b.iron));
    }
    beam(m, [0, 0, 0.001], [0, h + t * 0.3, 0], t * 0.8, t * 0.8, thin);
    m.box(0, -t * 1.05, 0, t * 0.24, t * 1.9, t * 1.12, cheap(b.iron));
  });
}
/** Its top along a -> b. */
export function girderBeam(m: Mason, a: P, b: P, h = 0.6, o: { w?: number; b?: Bearer; seats?: boolean } = {}) {
  const c: Coat = { ...(o.b ?? bearer).iron, cell: 4 },
    w = o.w ?? h * 0.6,
    dn = (p: P, k: number): P => [p[0], p[1] - k, p[2]];
  beam(m, dn(a, h / 2), dn(b, h / 2), h * 0.12, h - 0.1, { ...c, uv: h }, 'tb');
  beam(m, dn(a, 0.04), dn(b, 0.04), w, 0.08, c);
  beam(m, dn(a, h - 0.04), dn(b, h - 0.04), w, 0.08, c);
  if (o.seats ?? true) for (const [p, q] of [[a, b], [b, a]] as const) {
    const k = mixP(p, q, Math.min(0.2, 0.25 / dist(a, b)));
    m.at(k[0], k[1] - h - 0.3, k[2], Math.atan2(q[0] - p[0], q[2] - p[2]), () => m.box(0, 0, 0, w * 1.4, 0.3, 0.5, { ...cheap(c), tint: shade(c.tint!, 0.85) }));
  }
}
export function castPost(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { b?: Bearer; arms?: number; yaw?: number; tint?: number } = {}) {
  const c: Coat = { ...(o.b ?? bearer).iron, tex: 'iron', tint: o.tint ?? 0x7a736c, cell: 3 },
    r = thick / 2;
  turned(m, x, y, z, [[0, r * 2], [0.12, r * 2], [0.2, r * 1.3], [0.5, r * 1.25], [0.56, r]], 8, c, { caps: false });
  turned(m, x, y + 0.56, z, [[0, r], [h * 0.5, r * 0.94], [h - 1.1, r * 0.86]], 8, c, { caps: false });
  turned(m, x, y + h - 0.54, z, [[0, r * 0.86], [0.06, r * 1.3], [0.16, r * 1.3], [0.4, r * 2.1], [0.54, r * 2.2]], 8, c);
  for (let i = 0; i < (o.arms ?? 2); i++) m.at(x, y + h, z, (o.yaw ?? 0) + (i / (o.arms ?? 2)) * tau, () => tube(m, spline([[0, -1.4, r], [0, -0.9, r * 1.5], [0, -0.3, thick * 2], [0, -0.06, thick * 3.4]], 6), r * 0.3, cheap(c), { n: 5 }));
}
/** Bottom middle at (x,y,z), width along x, `deep` along z. Decks at every lift are 0.9 m wide boards you can stand on. */
export function scaffold(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; lift?: number; decks?: boolean; b?: Bearer; miss?: number } = {}) {
  const b = o.b ?? bearer,
    deep = o.deep ?? 1.3,
    lift = o.lift ?? 2.2,
    bays = Math.max(1, Math.round(w / 2.6)),
    rows = Math.floor(h / lift),
    r = chance(m, x, y, z, 67),
    pole = { ...cheap(b.wood) },
    R = 0.065;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i <= bays; i++) for (const f of [-1, 1]) {
      const X = (i / bays - 0.5) * w,
        up = h + 0.4 + r() * 1.2;
      m.bar([X, 0, (f * deep) / 2], [X + (r() - 0.5) * 0.12, up, (f * deep) / 2], R, pole, 5);
      m.hold([X, 0.3, (f * deep) / 2], [X, up - 0.2, (f * deep) / 2], 'pole');
    }
    for (let j = 1; j <= rows; j++) {
      for (const f of [-1, 1]) m.bar([-w / 2 - 0.4, j * lift - 0.1, (f * deep) / 2 + 0.08 * f], [w / 2 + 0.4, j * lift - 0.1, (f * deep) / 2 + 0.08 * f], R * 0.9, pole, 5);
      for (let i = 0; i <= bays; i++) {
        const X = (i / bays - 0.5) * w;
        m.bar([X + 0.1, j * lift - 0.03, -deep / 2 - 0.35], [X + 0.1, j * lift - 0.03, deep / 2 + 0.35], R * 0.8, pole, 4);
        if ((i + j) % 2) lashing(m, [X, j * lift - 0.07, deep / 2], R * 3, 0.03, [0, 1, 0], { turns: 3, tint: b.rope.tint });
      }
      if (o.decks ?? true) for (let i = 0; i < bays; i++) {
        if (r() < (o.miss ?? 0.12)) continue;
        for (let k = 0; k < 3; k++) m.box(((i + 0.5) / bays - 0.5) * w + (r() - 0.5) * 0.2, j * lift, ((k - 1) * deep) / 3.1, w / bays + 0.3, 0.07, deep / 3.4, { ...b.wood, tint: shade(b.wood.tint!, 1.5 + r() * 0.5), cell: 99 });
      }
    }
    for (let i = 0; i < bays; i++) if (r() < 0.8) m.bar([(i / bays - 0.5) * w, 0.2, deep / 2 + 0.14], [((i + 1) / bays - 0.5) * w, Math.min(h, lift * 2), deep / 2 + 0.14], R * 0.8, pole, 4);
  });
}
/** Middle at (x,y,z); its corners are tied to the four points you give, or go off to w and d. */
export function net(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { sag?: number; to?: P[]; tint?: number } = {}) {
  const n = 5,
    drop = o.sag ?? Math.min(w, d) * 0.12,
    at = (i: number, j: number): P => {
      const u = (i / n) * 2 - 1,
        v = (j / n) * 2 - 1;
      return [x + (u * w) / 2, y - drop * (1 - u * u) * (1 - v * v), z + (v * d) / 2];
    };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), { tex: 'net', tint: o.tint ?? 0xb8ac8c, solid: 'web', cell: 99 }, [[(i / n) * (w / 1.5), 0], [((i + 1) / n) * (w / 1.5), 0], [((i + 1) / n) * (w / 1.5), d / n / 1.5], [(i / n) * (w / 1.5), d / n / 1.5]]);
  const c: P[] = [at(0, 0), at(n, 0), at(n, n), at(0, n)];
  c.forEach((p, i) => {
    tube(m, [p, mixP(p, c[(i + 1) % 4], 0.5), c[(i + 1) % 4]], 0.05, cheap({ ...rope, tint: o.tint ?? rope.tint }), { n: 4, hold: 'cable' });
    if (o.to?.[i]) cable(m, o.to[i], p, { r: 0.05, sag: 0.1, bare: 'b', hold: false });
  });
}
/** The ceiling of a room under somebody's floor: its lowest face at y, w by d about (x,z). `light` colours the cracks. */
export function underside(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, d: number, o: { light?: number; every?: number; b?: Bearer; pipes?: number; washing?: boolean; glow?: number } = {}) {
  const b = o.b ?? bearer,
    c = chance(m, x, y, z, 71),
    every = o.every ?? 2.4,
    n = Math.max(1, Math.round(w / every)),
    up = 1,
    wood: Coat = { ...b.wood, cell: 5 };
  if (o.light) {
    m.quad([x - w / 2, y + up + 0.05, z - d / 2], [x + w / 2, y + up + 0.05, z - d / 2], [x + w / 2, y + up + 0.05, z + d / 2], [x - w / 2, y + up + 0.05, z + d / 2], { tint: o.light, glow: o.glow ?? 0.8, solid: 'wood', cell: 99 });
    m.quad([x - w / 2, y + up, z - d / 2], [x + w / 2, y + up, z - d / 2], [x + w / 2, y + up, z + d / 2], [x - w / 2, y + up, z + d / 2], { tex: 'crackboards', tint: shade(b.wood.tint!, 1.1), solid: 'wood', cell: 6 }, [[0, 0], [w / 3, 0], [w / 3, d / 3], [0, d / 3]]);
  } else m.quad([x - w / 2, y + up, z - d / 2], [x + w / 2, y + up, z - d / 2], [x + w / 2, y + up, z + d / 2], [x - w / 2, y + up, z + d / 2], { tex: 'underboards', tint: shade(b.wood.tint!, 1.1), solid: 'wood', cell: 6 });
  for (let i = 0; i <= n; i++) m.box(x + (i / n - 0.5) * (w - 0.4), y + 0.42, z, 0.3, 0.62, d, wood, 't');
  const k = Math.max(2, Math.round(d / 9));
  for (let i = 0; i < k; i++) m.box(x, y, z + ((i + 0.5) / k - 0.5) * d, w, 0.55, 0.5, { ...wood, tint: shade(b.wood.tint!, 0.9) });
  for (let i = 0; i < (o.pipes ?? 1); i++) {
    const zz = z + (c() - 0.5) * d * 0.8,
      X = x + (c() - 0.5) * w * 0.6;
    tube(m, [[x - w / 2, y + 0.24, zz], [X, y + 0.2, zz], [X, y - 0.9, zz]], 0.13, deco({ tex: 'iron', tint: 0x7d6a5a }), { n: 6 });
  }
  if (o.washing) {
    const zz = z + (c() - 0.5) * d * 0.5;
    const line = sag([x - w * 0.3, y, zz], [x + w * 0.3, y, zz + 1], 0.7, 8);
    tube(m, line, 0.02, cheap(b.rope), { n: 3 });
    for (let i = 1; i < 8; i++) if (c() < 0.7) m.card(line[i][0], line[i][1] - 1.05, line[i][2], 0.8, 1.05, (c() - 0.5) * 0.4, { tex: 'cloth', tint: pick(c, [0xb8a48c, 0x8c6a5c, 0x7c8a80, 0xd0c4ac]), cell: 99, double: true, solid: false });
  }
  if (o.light) {
    const q = Math.max(1, Math.round((w * d) / 260));
    for (let i = 0; i < q; i++) m.lamp(x + ((i + 0.5) / q - 0.5) * w * 0.8, y - 2.2, z + (c() - 0.5) * d * 0.5, o.light, 12, 0.7);
  }
  r?.mark?.('underside', x, y, z);
}
