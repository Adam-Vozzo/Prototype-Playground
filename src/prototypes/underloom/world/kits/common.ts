/**
 * Pieces every region shares. Each takes the Mason, a place, and options with good defaults; coats are the caller's, so that a room
 * keeps to its own few textures (16 draws a room: one per texture, one more if some of it sways).
 *
 *   ledge      any w x h x d       a platform with a worn, uneven lip that says "you can stand here"
 *   brokenEdge any length          where a floor stops: teeth of block or board over a ragged underside, 0.4-1.2 m of overhang
 *   stair      any width and slope real steps of at most 0.36 m, strings at the sides; 25 to 50 degrees
 *   ramp       any width and slope a slab you can run up
 *   railing    along any points    0.95 m: 'cord', 'iron' or 'wood'; solid unless told otherwise
 *   archway    W x H wall, w x h hole   with ring stones; h is to the crown
 *   pillar     0.4-3 m thick       square or turned, with a foot and a head
 *   joists     along any points    beams under a ceiling or a gallery
 *   skirting   along any points    0.25-0.6 m strip that hides where a wall meets a floor
 *   rubble     0.5-4 m across      lumps, the big ones solid
 *   roots      0.5-12 m            thread that has grown out of a wall, floor or ceiling and gone looking for water
 *   strands    cards               hanging ends along an edge: cheap cover for any straight line overhead
 *   clutter    1-2 m               a corner somebody used: crates, jars, reels, sacks
 *   lamp       0.3-0.6 m           hung, standing or on a bracket: glass, halo and light in one call
 *   daylight   any w x d           a hole in a ceiling with sky behind it, and the light that falls through
 *   distant    10-120 m            one flat loom part in the middle distance: 'comb', 'bobbin', 'hook', 'wheel', 'beams', 'needle', 'arch'
 *   stain      0.5-5 m             damp, soot or spill on a floor
 *
 * Jump metrics: standing jump 2.2 m up, running jump 4.5 m across, sprint 7 m; a ledge grab adds 1.3 m up.
 */
import { HAND } from '../../areas/mason';
import { beam, chance, deco, decal, dist, lie, lump, mix, mixP, pick, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';

export * from './line';

/* ---------- floors ---------- */
/** Platform standing on (x,y,z), top at y+h. `lip` false for none; sides in `open` ('nsew') carry on into something else and get none. */
export function ledge(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, coat: Coat, o: { top?: Coat; lip?: number | false; open?: string; under?: boolean } = {}) {
  const top = o.top ?? coat,
    r = chance(m, x, y, z, 1);
  m.box(x, y, z, w, h, d, { foot: 0.35, ...coat }, o.under === false ? 'b' : '', top);
  if (o.lip === false) return;
  const c = deco({ tex: top.tex, uv: top.uv, tint: o.lip ?? shade(top.tint ?? 0xffffff, 2.6) }),
    t = y + h + 0.012;
  for (const [side, nx, nz, long] of [
    ['s', 0, 1, w],
    ['n', 0, -1, w],
    ['e', 1, 0, d],
    ['w', -1, 0, d],
  ] as const) {
    if (o.open?.includes(side)) continue;
    const X = x + (nx * w) / 2,
      Z = z + (nz * d) / 2,
      n = Math.max(1, Math.round(long / 1.6));
    let a = -long / 2,
      wa = 0.05 + r() * 0.07;
    for (let i = 1; i <= n; i++) {
      const b = i === n ? long / 2 : -long / 2 + (long * (i + (r() - 0.5) * 0.5)) / n,
        wb = 0.04 + r() * 0.1,
        // Along the edge, left to right as you face it from outside.
        at = (s: number, in_: number, yy: number): P => [X + nz * s - nx * in_, yy, Z - nx * s - nz * in_];
      if (r() > 0.1) {
        m.quad(at(a, -0.012, t), at(b, -0.012, t), at(b, wb, t), at(a, wa, t), c);
        m.quad(at(a, -0.012, t - wa * 0.7), at(b, -0.012, t - wb * 0.7), at(b, -0.012, t), at(a, -0.012, t), c);
      }
      a = b;
      wa = wb;
    }
  }
}
/**
 * A floor that stops, along a -> b (left to right seen from the drop, both on the edge at floor height). Blocks or boards of different
 * lengths stick out of it, solid; under them it is torn away. `reach` is how far the longest goes out, `deep` the thickness.
 */
export function brokenEdge(m: Mason, a: P, b: P, coat: Coat, o: { reach?: number; deep?: number; each?: number; lip?: number; under?: Coat } = {}) {
  const long = dist(a, b),
    reach = o.reach ?? 1,
    deep = o.deep ?? 0.5,
    r = chance(m, a[0], a[1], a[2], long),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    lip = deco({ tex: coat.tex, uv: coat.uv, tint: o.lip ?? shade(coat.tint ?? 0xffffff, 2.4) });
  m.at(a[0], a[1], a[2], yaw, () => {
    let x = 0;
    while (x < long - 0.05) {
      const w = Math.min(long - x, (o.each ?? 0.8) * (0.6 + r() * 0.8)),
        // Never a gap: at worst the edge is flush.
        out = r() < 0.16 ? 0.02 : reach * (0.25 + 0.75 * r() ** 1.3),
        h = deep * (0.55 + r() * 0.45),
        drop = r() < 0.2 ? 0.05 + r() * 0.06 : 0;
      m.box(x + w / 2, -h - drop, out / 2 - 0.05, w - 0.03, h, out + 0.1, { cell: 99, ...coat }, 'n');
      m.quad([x + 0.02, 0.013 - drop, out], [x + w - 0.02, 0.013 - drop, out], [x + w - 0.02, 0.013 - drop, out - 0.09], [x + 0.02, 0.013 - drop, out - 0.09], lip);
      // What is left underneath, set back.
      const back = -0.2 - r() * 0.5,
        low = deep * (1 + r() * 1.4);
      m.quad([x, -low, back - 0.3], [x + w, -low * (0.8 + r() * 0.3), back - 0.3], [x + w, -h * 0.6, back + 0.3], [x, -h * 0.6, back + 0.3], deco({ foot: 0.4, ...(o.under ?? coat), tint: shade((o.under ?? coat).tint ?? 0xffffff, 0.8) }));
      x += w;
    }
  });
}
/** Steps from (x,y,z), the bottom of the first riser, going up along the frame's -z by `rise` over `run`. Turn it with m.at. */
export function stair(m: Mason, x: number, y: number, z: number, w: number, rise: number, run: number, coat: Coat, o: { side?: Coat | false; nose?: number | false; worn?: boolean; step?: number } = {}) {
  const n = Math.max(1, Math.ceil(rise / (o.step ?? 0.34))),
    h = rise / n,
    d = run / n,
    c: Coat = { cell: 3, ...coat },
    nose = deco({ tex: coat.tex, uv: coat.uv, tint: o.nose || shade(coat.tint ?? 0xffffff, 2.2) }),
    r = chance(m, x, y, z, n);
  for (let i = 0; i < n; i++) {
    const zz = z - i * d,
      yy = y + i * h;
    m.quad([x - w / 2, yy, zz], [x + w / 2, yy, zz], [x + w / 2, yy + h, zz], [x - w / 2, yy + h, zz], { ...c, tint: shade(coat.tint ?? 0xffffff, 0.86) });
    m.quad([x - w / 2, yy + h, zz], [x + w / 2, yy + h, zz], [x + w / 2, yy + h, zz - d], [x - w / 2, yy + h, zz - d], c);
    if (o.nose !== false) {
      // Worn in the middle, where people go.
      const k = w * (0.2 + r() * 0.12);
      for (const [p, q] of [[-w / 2, -k], [k, w / 2]]) m.quad([x + p, yy + h + 0.011, zz + 0.012], [x + q, yy + h + 0.011, zz + 0.012], [x + q, yy + h + 0.011, zz - 0.07], [x + p, yy + h + 0.011, zz - 0.07], nose);
    }
  }
  if (o.side === false) return;
  const s: Coat = { cell: 2.5, ...(o.side ?? coat) };
  for (const k of [-1, 1]) {
    const X = x + (k * w) / 2,
      p: P[] = [[X, y, z], [X, y, z - run], [X, y + rise, z - run], [X, y + h, z]];
    m.quad(...((k > 0 ? p : [p[1], p[0], p[3], p[2]]) as [P, P, P, P]), s);
  }
}
/** A slab from a to b (middles of its two ends, at the top), `w` wide, `h` thick. */
export const ramp = (m: Mason, a: P, b: P, w: number, h: number, coat: Coat) =>
  beam(m, [a[0], a[1] - h / 2, a[2]], [b[0], b[1] - h / 2, b[2]], w, h, coat);

/* ---------- edges ---------- */
export function railing(m: Mason, pts: P[], o: { style?: 'cord' | 'iron' | 'wood'; tint?: number; h?: number; solid?: boolean; gap?: number; tex?: string } = {}) {
  const style = o.style ?? 'cord',
    h = (o.h ?? 0.95) * HAND,
    tint = o.tint ?? 0x8a8070,
    post: Coat = deco({ tex: o.tex ?? (style === 'iron' ? 'iron' : 'plank'), tint }),
    r = chance(m, ...pts[0], 7);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = dist(a, b),
      n = Math.max(1, Math.round(long / (o.gap ?? (style === 'cord' ? 2.6 : 1.7)))),
      up = (p: P, k: number): P => [p[0], p[1] + k, p[2]];
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p = mixP(a, b, k / n),
        lean = (r() - 0.5) * 0.08;
      if (style === 'iron') m.bar(p, [p[0], p[1] + h, p[2]], 0.03, post, 5);
      else m.bar(p, [p[0] + lean, p[1] + h + (style === 'cord' ? 0.08 : 0), p[2] - lean], 0.045, post, 5, 0.037);
    }
    for (let k = 0; k < n; k++) {
      const p = mixP(a, b, k / n),
        q = mixP(a, b, (k + 1) / n);
      if (style === 'cord') {
        for (const [e, d] of [[h - 0.04, 0.13], [h * 0.52, 0.09]]) tube(m, sag(up(p, e), up(q, e), d * (0.7 + r() * 0.6), 3), 0.035, { tex: 'twist', tint: shade(tint, 1.35) }, { n: 4, caps: false });
      } else {
        beam(m, up(p, h), up(q, h), style === 'iron' ? 0.056 : 0.088, style === 'iron' ? 0.04 : 0.064, post);
        beam(m, up(p, h * 0.5), up(q, h * 0.5), 0.045, 0.045, post);
        if (style === 'iron') for (const t of [0.25, 0.5, 0.75]) m.bar(up(mixP(p, q, t), h * 0.5), up(mixP(p, q, t), h), 0.018, post, 3);
      }
    }
    if (o.solid ?? true)
      m.at((a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), () =>
        m.clip(0, 0, 0, 0.1, h + Math.abs(a[1] - b[1]), Math.hypot(b[0] - a[0], b[2] - a[2]), style === 'iron' ? 'metal' : 'wood'),
      );
  }
}
/** Strip along the foot of a wall through floor points. `out` is the way it faces: +1 to the left of the line as you walk it, seen from above. */
export function skirting(m: Mason, pts: P[], coat: Coat, o: { h?: number; thick?: number; out?: 1 | -1; loose?: boolean } = {}) {
  const h = o.h ?? 0.34,
    t = o.thick ?? 0.12,
    r = chance(m, ...pts[0], 3);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = o.out === -1 ? [pts[i], pts[i - 1]] : [pts[i - 1], pts[i]],
      long = dist(a, b),
      n = o.loose ? Math.max(1, Math.round(long / 1.4)) : 1;
    m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
      for (let k = 0; k < n; k++) {
        const l = long / n,
          hh = o.loose ? h * (0.65 + r() * 0.6) : h,
          tt = o.loose ? t * (0.7 + r()) : t;
        // Built as a slope so that nothing can perch on it and no foot catches.
        const z0 = k * l,
          z1 = z0 + l - (o.loose ? 0.02 : 0);
        m.quad([tt, 0, z1], [tt, 0, z0], [tt * 0.55, hh, z0], [tt * 0.55, hh, z1], deco(coat));
        m.quad([tt * 0.55, hh, z1], [tt * 0.55, hh, z0], [0, hh + 0.02, z0], [0, hh + 0.02, z1], deco({ ...coat, tint: shade(coat.tint ?? 0xffffff, 1.2) }));
        if (o.loose) for (const [z, s] of [[z0, -1], [z1, 1]]) m.quad(...((s < 0 ? [[0, 0, z], [tt, 0, z], [tt * 0.55, hh, z], [0, hh, z]] : [[tt, 0, z], [0, 0, z], [0, hh, z], [tt * 0.55, hh, z]]) as [P, P, P, P]), deco(coat));
      }
    });
  }
}
/** Loose ends hanging from a line overhead, a -> b. `h` how long. Cards: a dozen triangles for ten metres. */
export function strands(m: Mason, a: P, b: P, h: number, o: { tex?: string; tint?: number; wide?: number; gaps?: number; sway?: boolean } = {}) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(long / (o.wide ?? h * 0.55))),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    r = chance(m, ...a, 5);
  for (let i = 0; i < n; i++) {
    if (r() < (o.gaps ?? 0.15)) continue;
    const p = mixP(a, b, (i + 0.5) / n),
      k = h * (0.55 + r() * 0.55);
    // Hung from the top, so the sway that lifts a card's top end is not for these.
    m.card(p[0], p[1] - k, p[2] + (r() - 0.5) * 0.2, (long / n) * (1.05 + r() * 0.3), k, yaw + (r() - 0.5) * 0.5, { tex: o.tex ?? 'threads', tint: o.tint ?? 0xa89c84, cell: 3, sway: o.sway });
  }
}

/* ---------- walls ---------- */
/** Arch in a wall that faces +z, with proud ring stones on both faces: hole w wide and h to its crown in W x H, d thick. */
export function archway(m: Mason, x: number, y: number, z: number, W: number, H: number, w: number, h: number, d: number, coat: Coat, o: { ring?: Coat | false; stones?: number } = {}) {
  m.arch(x, y, z, W, H, w, h, d, { foot: 0.4, ...coat }, 8);
  if (o.ring === false) return;
  const n = o.stones ?? Math.max(7, Math.round(w * 2) | 1),
    R = w / 2,
    s0 = y + h - R,
    ringed = o.ring ?? { ...coat, tint: shade(coat.tint ?? 0xffffff, 1.2) },
    r = chance(m, x, y, z, 9);
  for (const f of [-1, 1])
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (i + 0.5)) / n,
        key = i === (n - 1) / 2,
        q = R + (key ? 0.62 : 0.36 + r() * 0.12),
        half = (Math.PI / n) * 0.48,
        z1 = z + f * (d / 2 + (key ? 0.16 : 0.09)),
        p = (rr: number, aa: number): P => [x + Math.cos(aa) * rr, s0 + Math.sin(aa) * rr, z1],
        c = deco({ ...ringed, tint: shade(ringed.tint ?? 0xffffff, 0.92 + r() * 0.2) }),
        four = [p(R - 0.03, a + half), p(R - 0.03, a - half), p(q, a - half), p(q, a + half)] as [P, P, P, P];
      const b = four.map(([px, py]): P => [px, py, z + (f * d) / 2]);
      m.quad(...((f > 0 ? four : [four[1], four[0], four[3], four[2]]) as [P, P, P, P]), c);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4,
          e = [four[k], b[k], b[j], four[j]] as [P, P, P, P];
        m.quad(...((f > 0 ? e : [e[3], e[2], e[1], e[0]]) as [P, P, P, P]), c);
      }
    }
}
/** Something that holds a roof up: `n` 4 is square, more is round. Foot and head stick out by a sixth. */
export function pillar(m: Mason, x: number, y: number, z: number, thick: number, h: number, coat: Coat, o: { n?: number; bands?: number; lean?: number; cap?: Coat } = {}) {
  const n = o.n ?? 8,
    R = (thick / 2) * (n === 4 ? Math.SQRT2 : 1),
    f = Math.min(0.5, h * 0.08),
    trim = o.cap ?? { ...coat, tint: shade(coat.tint ?? 0xffffff, 1.18) },
    turn = Math.PI / n;
  tilted(m, x, y, z, 0, 0, o.lean ?? 0, () => {
    turned(m, 0, 0, 0, [[0, R * 1.18], [f, R * 1.18], [f * 1.3, R]], n, { cell: 3, ...trim }, { turn, caps: false });
    // In lifts, so the light from the floor can fade up it.
    const k = Math.max(1, Math.round(h / 3));
    turned(m, 0, f * 1.3, 0, Array.from({ length: k + 1 }, (_, i): [number, number] => [((h - f * 2.6) * i) / k, R * (1 - 0.05 * Math.sin((i / k) * Math.PI))]), n, { cell: 3, ...coat }, { turn, caps: false });
    turned(m, 0, h - f * 1.3, 0, [[0, R], [f * 0.3, R * 1.2], [f * 1.3, R * 1.2]], n, { cell: 3, ...trim }, { turn });
    for (let i = 0; i < (o.bands ?? 0); i++) turned(m, 0, mix(h * 0.2, h * 0.8, (i + 0.5) / o.bands!), 0, [[0, R * 1.06], [0.12, R * 1.06]], n, deco(trim), { turn });
  });
}
/** Beams `every` metres under a ceiling: they run along a -> b's right-hand side for `span` metres. Points are at the beams' tops. */
export function joists(m: Mason, a: P, b: P, span: number, coat: Coat, o: { every?: number; w?: number; h?: number; solid?: boolean; miss?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.every ?? 1.8))),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    r = chance(m, ...a, 11),
    h = o.h ?? 0.28;
  m.at(...a, yaw, () => {
    for (let i = 0; i <= n; i++) if (r() > (o.miss ?? 0.08)) m.box((long * i) / n, -h, span / 2, o.w ?? 0.2, h, span, { cell: 4, solid: o.solid ? (coat.solid ?? 'wood') : false, ...(o.solid ? coat : { ...coat, solid: false }) }, 't');
  });
}

/* ---------- things that have fallen, grown or been left ---------- */
export function rubble(m: Mason, x: number, y: number, z: number, radius: number, coat: Coat, o: { n?: number; big?: number; solid?: boolean } = {}) {
  const r = chance(m, x, y, z, 13),
    n = o.n ?? Math.round(5 + radius * 4),
    most = o.big ?? 0.35 + radius * 0.2;
  m.small(() => {
    for (let i = 0; i < n; i++) {
      const a = r() * tau,
        q = radius * Math.sqrt(r()) * (i ? 1 : 0.3),
        s = most * (i ? 0.18 + 0.7 * r() ** 2 : 1);
      lump(m, x + Math.sin(a) * q, y - s * 0.12, z + Math.cos(a) * q, s * (0.9 + r() * 0.5), s * (0.5 + r() * 0.4), s, { ...coat, tint: shade(coat.tint ?? 0xffffff, 0.86 + r() * 0.3), solid: (o.solid ?? s > 0.45) ? (coat.solid ?? 'stone') : false }, r, s > 0.5 ? 6 : 5);
    }
  });
}
/**
 * Thread that has rooted. From (x,y,z) `n` cords creep out over `reach` metres and go down by `drop` (negative: they climb). `yaw`
 * and `fan` say which way: fan tau is all round. Thick ones can be grabbed with `hold`.
 */
export function roots(m: Mason, x: number, y: number, z: number, o: { n?: number; reach?: number; drop?: number; r?: number; yaw?: number; fan?: number; tint?: number; tex?: string; hold?: boolean; solid?: Coat['solid'] } = {}) {
  const c = chance(m, x, y, z, 17),
    n = o.n ?? 6,
    reach = o.reach ?? 3,
    drop = o.drop ?? 1.5,
    fan = o.fan ?? tau,
    R = o.r ?? reach * 0.05;
  for (let i = 0; i < n; i++) {
    const a = (o.yaw ?? 0) + (fan * (i + 0.5 + (c() - 0.5) * 0.7)) / n - fan / 2,
      len = reach * (0.55 + c() * 0.5),
      wob = (c() - 0.5) * 0.9,
      pts = [0, 0.3, 0.62, 1].map((t): P => {
        const b = a + wob * Math.sin(t * 4),
          q = len * t ** 0.8;
        return [x + Math.sin(b) * q, y + R * (1 - t) * 0.5 - drop * t ** 2.2 * (0.8 + c() * 0.3), z + Math.cos(b) * q];
      });
    tube(m, spline(pts, 6), (t) => R * (0.4 + c() * 0.1 + 0.6 * (1 - t)) * (1 - t * 0.7), { tex: o.tex ?? 'twist', tint: shade(o.tint ?? 0x8c8468, 0.85 + c() * 0.3), solid: o.solid ?? false }, { n: 5, hold: o.hold ? 'pole' : undefined });
  }
}
/** A corner somebody used. `what` picks from: crate, jar, reel, sack, bucket, book, basket. About 1.6 m across; the tall ones are solid. */
export function clutter(m: Mason, x: number, y: number, z: number, yaw: number, what: readonly ('crate' | 'jar' | 'reel' | 'sack' | 'bucket' | 'book' | 'basket')[], o: { tint?: number; n?: number; wide?: number } = {}) {
  const r = chance(m, x, y, z, 19),
    n = o.n ?? 5,
    wide = o.wide ?? 1.7,
    wood = o.tint ?? 0x9c8a70;
  m.small(() =>
    m.hand(x, y, z, yaw, () => {
      for (let i = 0; i < n; i++) {
        const px = ((i + 0.5) / n - 0.5) * wide + (r() - 0.5) * 0.2,
          pz = r() * 0.6 - (i % 2) * 0.35,
          kind = i < what.length ? what[i] : pick(r, what),
          k = 0.8 + r() * 0.4;
        m.at(px, 0, pz, (r() - 0.5) * 1.2, () => {
          if (kind === 'crate') m.box(0, 0, 0, 0.62 * k, 0.6 * k, 0.62 * k, { tex: 'crate', tint: wood, uv: 0.62 * k, cell: 99, solid: 'wood' }, 'b');
          else if (kind === 'reel') turned(m, 0, 0, 0, [[0, 0.26 * k], [0.06, 0.26 * k], [0.09, 0.12 * k], [0.12, 0.2 * k], [0.42 * k, 0.2 * k], [0.45 * k, 0.12 * k], [0.48 * k, 0.26 * k], [0.54 * k, 0.26 * k]], 8, deco({ tex: 'plank', tint: wood }));
          else if (kind === 'jar') turned(m, 0, 0, 0, [[0, 0.13], [0.06, 0.18], [0.34 * k, 0.2], [0.44 * k, 0.11], [0.52 * k, 0.13]], 8, deco({ tex: 'plaster', tint: shade(wood, 1.3) }));
          else if (kind === 'bucket') turned(m, 0, 0, 0, [[0, 0.16], [0.36 * k, 0.22], [0.36 * k, 0.17]], 8, deco({ tex: 'plank', tint: shade(wood, 0.8) }));
          else if (kind === 'basket') turned(m, 0, 0, 0, [[0, 0.22], [0.14, 0.31], [0.3 * k, 0.33], [0.32 * k, 0.26]], 9, deco({ tex: 'twist', uv: 0.4, tint: shade(wood, 1.1) }));
          else if (kind === 'sack') lump(m, 0, 0, 0, 0.62 * k, 0.5 * k, 0.5 * k, deco({ tex: 'cloth', tint: shade(wood, 1.15) }), r, 6);
          else for (let b = 0; b < 3; b++) m.at(0, b * 0.09, 0, (r() - 0.5) * 0.7, () => m.box(0, 0, 0, 0.3, 0.085, 0.22, deco({ tex: 'plaster', tint: pick(r, [0x8c5a48, 0x5e6a5c, 0xb0a080]) }), b ? 'b' : ''));
        });
      }
    }),
  );
}
/**
 * A lamp: light, halo and glass. 'hang' from (x,y,z) by `drop` metres of cord, 'post' standing on it, 'wall' out of a wall facing `yaw`.
 * `reach` is how far it lights. Give `r` or there is no halo.
 */
export function lamp(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { kind?: 'hang' | 'post' | 'wall'; drop?: number; h?: number; yaw?: number; color?: number; reach?: number; power?: number; size?: number; tint?: number; waver?: number } = {}) {
  const kind = o.kind ?? 'hang',
    s = (o.size ?? 1) * HAND,
    color = o.color ?? 0xffc27a,
    iron = deco({ tex: 'iron', tint: o.tint ?? 0x4e4a46 }),
    yaw = o.yaw ?? 0;
  let at: P = [x, y - (o.drop ?? 0.8), z];
  if (kind === 'post') {
    const h = (o.h ?? 2.5) * HAND;
    m.bar([x, y, z], [x, y + h, z], 0.06 * s, { ...iron, solid: 'metal' }, 6, 0.04 * s);
    turned(m, x, y, z, [[0, 0.17 * s], [0.12, 0.15 * s], [0.2, 0.07 * s]], 7, iron);
    const e: P = [x + Math.sin(yaw) * 0.42 * s, y + h - 0.16, z + Math.cos(yaw) * 0.42 * s];
    tube(m, spline([[x, y + h - 0.1, z], [x + Math.sin(yaw) * 0.16 * s, y + h + 0.16 * s, z + Math.cos(yaw) * 0.16 * s], e], 5), 0.03 * s, iron, { n: 4 });
    at = [e[0], e[1] - 0.16 * s, e[2]];
  } else if (kind === 'wall') {
    const e: P = [x + Math.sin(yaw) * 0.45 * s, y + 0.12, z + Math.cos(yaw) * 0.45 * s];
    tube(m, spline([[x, y - 0.2, z], [x + Math.sin(yaw) * 0.2 * s, y + 0.16, z + Math.cos(yaw) * 0.2 * s], e], 5), 0.03 * s, iron, { n: 4 });
    at = [e[0], e[1] - 0.18 * s, e[2]];
  } else m.bar([x, y, z], [at[0], at[1] + 0.2 * s, at[2]], 0.012 * s, iron, 3);
  const [X, Y, Z] = at;
  turned(m, X, Y - 0.15 * s, Z, [[0, 0.05 * s], [0.05 * s, 0.12 * s], [0.2 * s, 0.13 * s], [0.27 * s, 0.07 * s]], 7, { tint: color, glow: 1, solid: false });
  turned(m, X, Y + 0.1 * s, Z, [[0, 0.2 * s], [0.05 * s, 0.16 * s], [0.14 * s, 0.04 * s]], 7, iron);
  turned(m, X, Y - 0.19 * s, Z, [[0, 0.03 * s], [0.045 * s, 0.09 * s]], 6, iron);
  m.lamp(X, Y - 0.05, Z, color, o.reach ?? 11, o.power ?? 1.8);
  r?.halo?.(X, Y, Z, color, 1.5 * s, 0.5, o.waver ?? 0.08);
  return at;
}
/**
 * Light from above in a roofed room: a hole in the ceiling at height y with the sky in it, and lamps down the shaft that stand in for
 * daylight. `down` is how far it falls (to the floor). Leaves a mark 'shaft' for `live` to hang a visible beam in.
 */
export function daylight(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, d: number, o: { down?: number; color?: number; power?: number; frame?: Coat; n?: number } = {}) {
  const color = o.color ?? 0xdcebc4,
    down = o.down ?? 8,
    c = chance(m, x, y, z, 23),
    // Ragged, unless it is framed.
    rim = Array.from({ length: 10 }, (_, i): P => {
      const a = -(i / 10) * tau,
        k = o.frame ? 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) : 0.8 + c() * 0.3;
      return [x + (Math.sin(a) * w * k) / 2, y - 0.03, z + (Math.cos(a) * d * k) / 2];
    });
  m.poly(rim, { tint: color, glow: 1, solid: false, cell: 99 });
  if (o.frame) for (const s of [-1, 1]) {
    m.box(x + (s * w) / 2, y - 0.3, z, 0.24, 0.3, d + 0.24, deco(o.frame), 't');
    m.box(x, y - 0.3, z + (s * d) / 2, w + 0.24, 0.3, 0.24, deco(o.frame), 't');
  }
  const n = o.n ?? Math.max(1, Math.round(down / 7));
  for (let i = 0; i < n; i++) m.lamp(x, y - 1 - ((down - 2) * (i + 0.2)) / n, z, color, Math.max(w, d) * 1.6 + 8, (o.power ?? 1.7) / Math.sqrt(n));
  r?.mark?.('shaft', x, y, z);
}
/** Damp, soot, spill: a dark patch with an edge of texels. */
export const stain = (m: Mason, x: number, y: number, z: number, size: number, tint = 0x5a5048, yaw = 0) => decal(m, x, y, z, size, size * 0.8, yaw, { tex: 'stain', tint });

/* ---------- the middle distance ---------- */
/**
 * One flat-shaded loom part, too big, further off than you can go: what makes a hall look like a corner of something. No texture, so
 * that fog can do the work; all of a room's together are one draw. `size` is its longest side; it stands on y (hook, wheel: hangs).
 */
export function distant(m: Mason, kind: 'comb' | 'bobbin' | 'hook' | 'wheel' | 'beams' | 'needle' | 'arch', x: number, y: number, z: number, size: number, yaw: number, tint: number, o: { solid?: boolean } = {}) {
  const c: Coat = { tint, cell: 99, solid: o.solid ? 'stone' : false },
    r = chance(m, x, y, z, 29),
    s = size;
  m.at(x, y, z, yaw, () => {
    if (kind === 'comb') {
      m.box(0, s * 0.5, 0, s, s * 0.09, s * 0.05, c);
      m.box(0, 0, 0, s, s * 0.05, s * 0.05, c);
      for (let i = 0; i < 26; i++) if (r() > 0.09) m.box(((i + 0.5) / 26 - 0.5) * s, s * 0.05 * (r() < 0.08 ? 4 : 1), 0, s * 0.014, s * 0.46, s * 0.02, c, 'tb');
    } else if (kind === 'bobbin') {
      const f = s * 0.3;
      turned(m, 0, 0, 0, [[0, f], [s * 0.05, f], [s * 0.09, f * 0.45], [s * 0.13, f * 0.72], [s * 0.45, f * 0.82], [s * 0.82, f * 0.6], [s * 0.87, f * 0.4], [s * 0.92, f * 0.9], [s, f * 0.9]], 12, c);
    } else if (kind === 'hook') {
      tube(m, spline([[0, 0, 0], [0, -s * 0.5, 0], [s * 0.02, -s * 0.72, 0], [s * 0.16, -s * 0.94, 0], [s * 0.34, -s * 0.84, 0], [s * 0.33, -s * 0.66, 0]], 16), (t) => s * 0.03 * (1 + 0.5 * Math.sin(t * Math.PI)) * (t > 0.85 ? (1 - t) * 5 + 0.2 : 1), c, { n: 7 });
    } else if (kind === 'wheel') {
      const q = s / 2;
      tube(m, ring(0, 0, 0, q, 20), q * 0.07, c, { n: 5, caps: false });
      tube(m, ring(0, 0, 0, q * 0.16, 8), q * 0.08, c, { n: 5, caps: false });
      for (let i = 0; i < 8; i++) if (i !== 5) m.bar([Math.sin((i * tau) / 8) * q * 0.14, Math.cos((i * tau) / 8) * q * 0.14, 0], [Math.sin((i * tau) / 8) * q, Math.cos((i * tau) / 8) * q, 0], q * 0.035, c, 4);
    } else if (kind === 'beams') {
      for (let i = 0; i < 4; i++) beam(m, [-s / 2, s * (0.1 + i * 0.16), (r() - 0.5) * s * 0.2], [s / 2, s * (0.1 + i * 0.16 + (r() - 0.5) * 0.14), (r() - 0.5) * s * 0.2], s * 0.03, s * 0.045, c);
      for (let i = 0; i < 3; i++) m.box((i - 1) * s * 0.36, 0, 0, s * 0.045, s * 0.75, s * 0.045, c);
    } else if (kind === 'needle') {
      turned(m, 0, 0, 0, [[0, s * 0.002], [s * 0.18, s * 0.013], [s * 0.86, s * 0.016]], 7, c, { caps: false });
      for (const q of [-1, 1]) tube(m, spline([[0, s * 0.85, 0], [q * s * 0.018, s * 0.9, 0], [q * s * 0.016, s * 0.96, 0], [0, s, 0]], 6), s * 0.007, c, { n: 5 });
    } else {
      for (const q of [-1, 1]) m.box(q * s * 0.36, 0, 0, s * 0.13, s * 0.62, s * 0.12, c, 'b');
      m.arch(0, s * 0.3, 0, s * 0.85, s * 0.5, s * 0.6, s * 0.4, s * 0.1, c, 8);
    }
  });
  function ring(cx: number, cy: number, cz: number, q: number, n: number) {
    return Array.from({ length: n + 1 }, (_, i): P => [cx + Math.sin((i / n) * tau) * q, cy + Math.cos((i / n) * tau) * q, cz]);
  }
}
/** Ground heaped against a wall or in a corner: a quarter mound w wide and d deep, `h` high at the back (-z). */
export function bank(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, coat: Coat, o: { rough?: number; n?: number } = {}) {
  const c = chance(m, x, y, z, 31),
    n = o.n ?? 6,
    seed = Array.from({ length: 80 }, () => c());
  lie(m, x, z, w, d, n, 4, (u, v) => {
    const side = Math.max(0, 1 - Math.abs(u) ** 3),
      back = ((1 - v) / 2) ** 1.4,
      k = seed[Math.round((u + 1) * 3.2 + (v + 1) * 17) % 80];
    return y - 0.04 + h * side * back * (1 + (k - 0.5) * (o.rough ?? 0.4));
  }, { solid: 'earth', ...coat });
}
