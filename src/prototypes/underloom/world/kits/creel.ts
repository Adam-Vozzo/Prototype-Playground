/**
 * The Creel: racks of bobbins to the vanishing point, dust standing in slats of light. Amber, beech, oil; oxblood thread.
 *
 *   rack        any w x h, 1-3 m deep       a frame of shelves with bobbins on pegs; near ones real, `flat` ones painted. `stand` 0..1 how many stand up, `lit` 1-4 gaps with a candle and a job half done. Shelves every 1.6-3 m are floors
 *   bobbin      0.6-9 m tall                one of them, standing or (`lie`) on its side; its flange is a platform
 *   barrels     any length                  a row of bobbins on one axle, end to end: walk on them
 *   spindle     3-24 m                      upright and pointed, in a whorl; can be climbed
 *   sheet       any span                    parallel threads from a bar to a bar, 5-60 of them, one missing. Some hold
 *   fan         any span                    the same, all going to one eye
 *   bobbinStair 4-20 m up                   bobbins on a string round a post, each 0.9 m higher than the last
 *   shelf       any w x d                   plank on brackets, with a pale lip: the platform of the place
 *   swift       2-7 m                       a wool-winder's umbrella: ribs you can hang from
 *   pulley      1-6 m                       grooved wheel in a cheek block, on a wall or hung
 *   slats       any w x h                   boarded wall with light through its gaps, light on the floor, and marks for shafts
 *   lift        3 x 3 x 3.2 m               the goods lift: cage, brass plate, a lamp in the roof. Leaves the mark 'lift'
 *   quills      0.4-3 m tall                paper tubes, standing about or nested, for the queue
 *   nook        2-5 m                       a cluster to scatter at eye level: 'bobbins', 'bench', 'baskets', 'winding'
 *   roost       any length                  a line with pegs and feathers under it
 *   vent        2-6 m                       a grating in the floor with warm air in it (a zone of lift)
 *   gap         1-3 m                       a missing plank: a view slot in a wall, bright
 *
 * Coats: `floor`, `wall`, `wood`, `turnedWood`. Colours: `threads`, `RED` for what carries one, `kept(x, y, z)` for what stands on a shelf at that place of the world.
 * Textures: beech wound tally dustboard rack racked spools strung feather label.
 * See them: tools/underloom/kit-sheet.mjs creel pieces
 */
import { beam, chance, deco, dist, mix, mixP, pick, ring, sag, shade, sign, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import { clutter, lamp, ledge } from './common';
import { kept } from '../regions/creel/kept';
export { deco, shade } from './line';
export { kept };

/** The colours of thread here. None of them is loud: that is for `RED`. */
export const threads = [0xc99088, 0xdcb878, 0xeadfc0, 0x9cb09c, 0x8c80a4];
/** What carries one: the bobbins that roll, the ones that are a stair, the thread that will be the last. Nothing else in the Creel is red. */
export const RED = 0xe62a0c;
export const hue = { beech: 0xe8cfae, rack: 0xb08c74, dark: 0x5a4650, dust: 0xd8c29c, brass: 0xc09a58, lamp: 0xffc36a, day: 0xffd896 };
export const floor: Coat = { tex: 'plank', tint: 0xf2cfa8, solid: 'wood' };
export const wall: Coat = { tex: 'plank', tint: 0xb08e7c, solid: 'wood', foot: 0.4 };
export const wood: Coat = { tex: 'roving', tint: hue.rack, solid: 'wood', foot: 0.3 };
export const turnedWood: Coat = { tex: 'beech', tint: hue.beech, solid: 'wood' };

/** Foot at (x,y,z), or the middle of its underside when it lies along x. `full` 0..1 how much thread is left. */
export function bobbin(m: Mason, x: number, y: number, z: number, h: number, o: { tint?: number; lie?: boolean; yaw?: number; full?: number; wide?: number; n?: number; solid?: boolean; loose?: boolean } = {}) {
  const f = h * (o.wide ?? 0.32),
    full = o.full ?? 0.85,
    core = f * 0.42,
    n = o.n ?? (h > 3 ? 14 : h > 1.2 ? 10 : 8),
    solid = o.solid ?? h > 0.8,
    w: Coat = { ...turnedWood, solid: solid ? 'wood' : false, cell: h > 3 ? 3 : 99, uv: h > 3 ? 3 : 2 },
    t: Coat = { tex: 'wound', tint: o.tint ?? threads[0], solid: solid ? 'cloth' : false, cell: h > 3 ? 3 : 99, uv: Math.max(0.7, Math.min(2.4, h * 0.4)) },
    e = h * 0.07,
    make = () => {
      turned(m, 0, 0, 0, [[0, f * 0.94], [e * 0.3, f], [e * 0.8, f], [e, f * 0.92]], n, w, { caps: true });
      turned(m, 0, h - e, 0, [[0, f * 0.92], [e * 0.2, f], [e * 0.7, f], [e, f * 0.94]], n, w, { caps: true });
      const r = mix(core, f * 0.9, full);
      if (full < 0.95) turned(m, 0, e, 0, [[0, core], [h - 2 * e, core]], n, w, { caps: false });
      if (full > 0) turned(m, 0, e, 0, [[(h - 2 * e) * 0.02, core], [(h - 2 * e) * 0.1, r * 0.97], [(h - 2 * e) * 0.5, r], [(h - 2 * e) * 0.9, r * 0.97], [(h - 2 * e) * 0.98, core]], n, t, { caps: false });
      // The hole for the peg.
      const hole = Array.from({ length: 7 }, (_, i): P => [Math.sin((i / 7) * tau) * f * 0.2, h + 0.006, Math.cos((i / 7) * tau) * f * 0.2]);
      m.poly(hole, deco({ tint: 0x1c120a }));
      if (o.loose) tube(m, spline([[f * 0.86, h * 0.7, 0], [f * 1.2, h * 0.4, f * 0.2], [f * 1.1, 0.03, f * 0.6], [f * 1.9, 0.03, f * 0.4], [f * 2.4, 0.03, f * 1.2]], 10), 0.03, deco({ tex: 'twist', uv: 0.4, tint: o.tint ?? threads[0] }), { n: 4 });
    };
  if (o.lie) m.at(x, y + f, z, o.yaw ?? 0, () => tilted(m, -h / 2, 0, 0, 0, 0, -Math.PI / 2, make));
  else m.at(x, y, z, o.yaw ?? 0, make);
}
/** Cheap one for shelves: axis towards +z, its end is what you see. 40 triangles. */
function pegged(m: Mason, x: number, y: number, z: number, R: number, l: number, tint: number, solid: boolean) {
  const n = 7,
    p = (i: number, r: number, zz: number): P => [x + Math.sin((i / n) * tau) * r, y + Math.cos((i / n) * tau) * r, zz],
    w = deco({ tex: 'beech', tint: hue.beech }),
    t = deco({ tex: 'wound', tint, uv: 0.8 });
  for (const [z0, z1, r, c] of [[z - l * 0.1, z, R, w], [z - l * 0.9, z - l * 0.1, R * 0.84, t]] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2,
        b = ((i + 1) / n) * 2;
      m.quad(p(i + 1, r, z1), p(i + 1, r, z0), p(i, r, z0), p(i, r, z1), c, [[b, 0], [b, l / 1.2], [a, l / 1.2], [a, 0]]);
    }
  m.poly(Array.from({ length: n }, (_, i) => p(n - i, R, z)), w);
  m.poly(Array.from({ length: 5 }, (_, i): P => [x + Math.sin((-i / 5) * tau) * R * 0.24, y + Math.cos((-i / 5) * tau) * R * 0.24, z + 0.012]), deco({ tint: 0x1c120a }));
  if (solid) m.clip(x, y - R * 0.8, z - l / 2, R * 1.5, R * 1.6, l, 'cloth');
}
/** The same standing up, so that its thread shows. 70 triangles. */
export function stood(m: Mason, x: number, y: number, z: number, R: number, h: number, tint: number, n = 7, solid = true) {
  const w = deco({ tex: 'beech', tint: hue.beech }),
    e = h * 0.09;
  turned(m, x, y, z, [[0, R], [e, R]], n, w, { caps: 'top' });
  turned(m, x, y + e, z, [[0, R * 0.5], [h * 0.08, R * 0.82], [h * 0.74, R * 0.82], [h * 0.82, R * 0.5]], n, deco({ tex: 'wound', tint, uv: 0.8, glow: 0.25 }), { caps: false });
  turned(m, x, y + h - e, z, [[0, R], [e, R]], n, w);
  if (solid) m.clip(x, y, z, R * 1.5, h, R * 1.5, 'cloth');
}
/** Bottom middle of its open front at (x,y,z), going back (-z) by `deep`. `free`: is there room for a reel of that radius at this place of the world, or does something stand there? */
export function rack(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; shelf?: number; each?: number; full?: number; flat?: boolean; back?: boolean; stand?: number; lit?: number; free?: (x: number, z: number, R: number) => boolean } = {}) {
  let left = o.lit ?? 0;
  const deep = o.deep ?? 1.5,
    sh = o.shelf ?? 2.2,
    rows = Math.max(1, Math.floor(h / sh + 0.02)),
    bays = Math.max(1, Math.round(w / 4)),
    r = chance(m, x, y, z),
    each = o.each ?? sh * 0.52,
    dark = { ...wood, tint: shade(hue.rack, 0.75), cell: 4 },
    // With a back on it nobody sees these, and they would all lie in its plane.
    hid = (o.back ?? true) ? 'n' : '';
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i <= bays; i++) m.box((i / bays - 0.5) * w, 0, -deep / 2, 0.24, h - 0.015, deep, { ...wood, cell: 4 }, 'b' + hid);
    if (o.back ?? true) m.quad([-w / 2, 0, -deep], [w / 2, 0, -deep], [w / 2, h, -deep], [-w / 2, h, -deep], o.flat ? { tex: 'spools', tint: 0xffffff, solid: 'wood', cell: 4, glow: 0.12 } : { ...dark, tint: shade(hue.dark, 0.7), foot: 0 });
    for (let j = 0; j <= rows; j++) {
      const yy = Math.min(h - 0.12, j * sh);
      m.box(0, yy, -deep / 2 + 0.05, w, 0.12, deep + 0.1, { ...wood, cell: 3, foot: 0 }, (j ? '' : 'b') + hid, { ...floor, cell: 3 });
      if (j) m.quad([-w / 2, yy + 0.133, 0.1], [w / 2, yy + 0.133, 0.1], [w / 2, yy + 0.133, 0.02], [-w / 2, yy + 0.133, 0.02], deco({ tex: 'beech', tint: 0xf4dcae }));
      if (o.flat || j === rows) continue;
      const R = Math.min(each * 0.44, (sh - 0.4) * 0.42),
        // One that stands goes no further back than the boards do.
        small = Math.min(R, (deep - 0.3) / 2),
        clear = w / bays - 0.3,
        row: { px: number; R: number; up: boolean }[] = [];
      // Each bay is filled for itself, with what fits between its two uprights.
      for (let b = 0; b < bays; b++) {
        const these: { R: number; up: boolean }[] = [];
        for (let sum = 0; ; ) {
          const up = r() < (o.stand ?? 0.62),
            one = up ? small : R;
          if (these.length && sum + one * 1.7 > clear) break;
          these.push({ R: one, up });
          sum += one * 2.06;
        }
        const wide = these.reduce((s, t) => s + t.R * 2, 0),
          k = Math.min(1, (clear - 0.04 * these.length) / wide),
          air = (clear - wide * k) / these.length;
        let u = (b / bays - 0.5) * w + 0.15;
        for (const t of these) {
          row.push({ px: u + air / 2 + t.R * k, R: t.R * k, up: t.up });
          u += air + t.R * k * 2;
        }
      }
      for (const [i, { px, R, up }] of row.entries()) {
        if (r() > (o.full ?? 0.86)) {
          // Somebody was in the middle of this one: a stub of candle, and a bobbin half wound off.
          if (left > 0 && j < 3 && (i * 7 + j * 5) % 3 === 0) {
            left--;
            turned(m, px + 0.1, yy + 0.13, -0.2, [[0, 0.11], [0.02, 0.05], [0.16, 0.045]], 6, deco({ tint: 0xf0e2c0 }));
            turned(m, px + 0.1, yy + 0.29, -0.2, [[0, 0.012], [0.04, 0.026], [0.11, 0.003]], 5, deco({ tint: hue.lamp, glow: 1 }));
            bobbin(m, px - R * 0.6, yy + 0.13, -0.24, Math.min(0.6, sh * 0.3), { lie: true, yaw: 0.5, full: 0.3, loose: true, tint: threads[0], solid: false });
            m.lamp(px, yy + 0.55, 0.3, hue.lamp, 5 + sh, 1.2);
          }
          continue;
        }
        const w0 = m.world(px, yy, 0),
          tint = kept(w0.x, w0.y, w0.z),
          mid = m.world(px, yy, -0.1 - R);
        if (o.free && !o.free(mid.x, mid.z, R)) continue;
        if (up) stood(m, px, yy + 0.13, -0.05 - R - r() * Math.min(0.2, deep - 0.1 - 2 * R), R, Math.min(sh * 0.74, R * 2.7), tint);
        else pegged(m, px, yy + 0.12 + R, -0.12 - r() * 0.2, R, deep * 0.7, tint, true);
      }
    }
    for (let i = 0; i < Math.min(5, bays); i++) if (r() < 0.6) sign(m, ((i + 0.5) / bays - 0.5) * w, Math.floor(r() * Math.min(3, rows)) * sh - 0.12 + (rows > 1 ? sh : 0), 0.08, 0.5, 0.3, 0, { tex: 'label', tint: 0xffffff });
  });
}
/** A row of bobbins on one axle from a to b (its middle line), touching. */
export function barrels(m: Mason, a: P, b: P, R: number, o: { each?: number; tints?: number[] } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? R * 2.6))),
    r = chance(m, ...a),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  m.at(...a, yaw, () => {
    tube(m, [[-0.5, 0, 0], [long + 0.5, 0, 0]], R * 0.16, deco({ tex: 'iron', tint: 0xa08c70 }), { n: 6 });
    for (let i = 0; i < n; i++) bobbin(m, ((i + 0.5) / n) * long, -R, 0, long / n - 0.06, { lie: true, wide: R / (long / n - 0.06), tint: (o.tints ?? threads)[Math.floor(r() * (o.tints ?? threads).length)], full: 0.7 + r() * 0.3, n: 11, solid: true });
  });
}
export function spindle(m: Mason, x: number, y: number, z: number, h: number, o: { tint?: number; wound?: number; thick?: number; hold?: boolean } = {}) {
  const k = o.thick ?? Math.max(0.12, h * 0.018);
  turned(m, x, y, z, [[0, k * 3.2], [0.1, k * 3.4], [0.22, k * 3.2], [0.34, k * 1.2]], 9, { ...turnedWood, tint: shade(hue.beech, 0.85) }, { caps: false });
  turned(m, x, y + 0.34, z, [[0, k * 1.1], [h * 0.12, k * 1.5], [h * 0.2, k], [h * 0.62, k * 0.8], [h - 0.4, k * 0.3], [h - 0.34, 0.01]], 7, { ...turnedWood, cell: 4 }, { caps: false });
  turned(m, x, y + 0.34 + h * 0.2, z, [[0, k * 1.6], [0.12, k * 3.6], [0.24, k * 3.6], [0.36, k * 1.4]], 9, { ...turnedWood, tint: shade(hue.beech, 1.2) }, { caps: false });
  const w = o.wound ?? 0.5;
  if (w > 0) turned(m, x, y + 0.72 + h * 0.2, z, [[0, k * 1.2], [h * 0.03, k * (1.4 + w * 2)], [h * 0.24, k * (1.2 + w * 1.4)], [h * 0.4, k * 0.9]], 8, { tex: 'wound', tint: o.tint ?? threads[0], solid: 'cloth', cell: 4 }, { caps: false });
  if (o.hold ?? true) m.hold([x, y + h * 0.62, z], [x, y + h - 0.6, z], 'pole');
}
/** Threads from the bar a0-a1 to the bar b0-b1. `hold` makes every so-manyth one real enough to ride. */
export function sheet(m: Mason, a0: P, a1: P, b0: P, b1: P, n: number, o: { tint?: number; r?: number; sag?: number; hold?: number; bars?: boolean; miss?: number } = {}) {
  const c = chance(m, ...a0),
    gone = Math.floor(n * (0.3 + c() * 0.4));
  for (let i = 0; i < n; i++) {
    if (i === gone && n > 4) continue;
    const t = n > 1 ? i / (n - 1) : 0.5,
      a = mixP(a0, a1, t),
      b = mixP(b0, b1, t),
      held = !!o.hold && i % o.hold === 0,
      s = (o.sag ?? 0) * (0.8 + c() * 0.4);
    tube(m, s ? sag(a, b, s, 6) : [a, b], (o.r ?? 0.022) * (held ? 2 : 0.75 + c() * 0.5), deco(held ? { tex: 'twist', uv: 0.5, tint: o.tint ?? threads[2] } : { tint: shade(o.tint ?? threads[2], 0.8 + c() * 0.35) }), { n: held ? 5 : 3, caps: false, hold: held ? 'cable' : undefined });
  }
  if (o.bars ?? true) for (const [p, q] of [[a0, a1], [b0, b1]]) if (dist(p, q) > 0.3) tube(m, [mixP(p, q, -0.06), mixP(p, q, 1.06)], 0.09, deco(turnedWood), { n: 7 });
}
export const fan = (m: Mason, a0: P, a1: P, eye: P, n: number, o: Parameters<typeof sheet>[6] = {}) => {
  sheet(m, a0, a1, eye, eye, n, o);
  tube(m, ring(eye[0], eye[1], eye[2], 0.13, { up: true, n: 8 }), 0.035, deco({ tex: 'brass', tint: hue.brass }), { n: 4, caps: false });
};
/** Round a post at (x,y,z): `n` bobbins, each a platform about 1.5 m across. */
export function bobbinStair(m: Mason, x: number, y: number, z: number, up: number, o: { r?: number; rise?: number; turn?: number; from?: number; size?: number; post?: boolean } = {}) {
  const rise = o.rise ?? 0.9,
    n = Math.round(up / rise),
    R = o.r ?? 2.6,
    s = o.size ?? 1.6,
    r = chance(m, x, y, z),
    line: P[] = [];
  if (o.post ?? true) turned(m, x, y, z, Array.from({ length: 5 }, (_, i): [number, number] => [((up + 3) * i) / 4, 0.36 - i * 0.02]), 9, { ...turnedWood, cell: 4 });
  for (let i = 0; i < n; i++) {
    const a = (o.from ?? 0) + i * (o.turn ?? 0.72),
      p: P = [x + Math.sin(a) * R, y + (i + 1) * rise, z + Math.cos(a) * R];
    line.push([p[0], p[1] - 0.5, p[2]]);
    bobbin(m, p[0], p[1] - 1.1, p[2], 1.1, { wide: s / 2.2, tint: RED, n: 10, full: 0.6 + r() * 0.3, solid: true });
    // The lower flange sits in a fork on a radial oak arm. Keep the iron
    // collars clear of the next one up, even on a short rise.
    const arm = { ...wood, tint: 0x906043, solid: false as const },
      iron = deco({ tex: 'iron', tint: 0x674943 }),
      foot = p[1] - 1.1;
    m.at(x, foot, z, a, () => {
      m.box(0, -0.31, R * 0.5, 0.36, 0.28, R, arm, 'ns');
      m.box(0, -0.33, R, s * 0.64, 0.34, 0.48, arm);
      m.box(0, -0.36, R - s * 0.44, 0.41, 0.4, 0.18, iron);
      if (i > 0) {
        turned(m, 0, -0.51, 0, [[0, 0.38], [0.08, 0.47], [0.47, 0.47], [0.55, 0.38]], 9, iron);
        beam(m, [0, -0.75, 0.22], [0, -0.24, R * 0.59], 0.19, 0.2, arm);
      }
    });
  }
  if (line.length > 2) tube(m, spline(line, n * 2), 0.035, deco({ tex: 'twist', uv: 0.5, tint: 0xe9b44c }), { n: 4 });
}
/** Top middle at (x,y,z); brackets go back to a wall at -z. */
export function shelf(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { yaw?: number; brackets?: number; hung?: number; thick?: number } = {}) {
  const t = o.thick ?? 0.22;
  m.at(x, y, z, o.yaw ?? 0, () => {
    ledge(m, 0, -t, 0, w, t, d, { ...wood, foot: 0 }, { top: { ...floor, cell: 2 }, lip: 0xf4dcae, under: false });
    // One is mostly under it, looking for the next: boards laid across, and what they are nailed to.
    m.box(0, -t - 0.03, 0, w - 0.08, 0.03, d - 0.08, { ...deco(floor), tint: shade(floor.tint!, 0.62), foot: 0 }, 'tnsew');
    for (const q of d > 2.6 ? [-0.36, 0, 0.36] : [-0.32, 0.32]) m.box(0, -t - 0.2, q * d, w - 0.24, 0.18, 0.2, { ...deco(wood), tint: shade(wood.tint!, 0.8), foot: 0 }, 't');
    const n = o.brackets ?? Math.max(2, Math.round(w / 2.4));
    if (o.hung) for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(m, [[sx * w * 0.44, -t, sz * d * 0.4], [sx * w * 0.44, o.hung, sz * d * 0.4]], 0.045, deco({ tex: 'twist', tint: hue.dust }), { n: 4, hold: 'pole' });
    else for (let i = 0; i < n; i++) {
      const X = ((i + 0.5) / n - 0.5) * w;
      beam(m, [X, -t - 0.05, d * 0.34], [X, -t - d * 0.6, -d * 0.48], 0.13, 0.16, deco(wood));
      m.box(X, -t - d * 0.72, -d / 2 + 0.07, 0.16, d * 0.7, 0.14, deco(wood));
    }
  });
}
export function swift(m: Mason, x: number, y: number, z: number, s: number, o: { tint?: number; h?: number; hold?: boolean } = {}) {
  const h = o.h ?? s * 0.9,
    R = s / 2,
    n = 8,
    thin = deco({ ...turnedWood, tint: shade(hue.beech, 1.1) });
  turned(m, x, y, z, [[0, s * 0.16], [s * 0.05, s * 0.15], [s * 0.09, s * 0.035], [h * 0.98, s * 0.03], [h, s * 0.05], [h * 1.06, s * 0.03]], 9, { ...turnedWood, cell: 3 });
  const mid: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau,
      p = (r: number, yy: number, da = 0): P => [x + Math.sin(a + da) * r, y + yy, z + Math.cos(a + da) * r],
      e = p(R, h * 0.62);
    mid.push(e);
    beam(m, p(s * 0.04, h * 0.32), p(R * 1.02, h * 0.8, 0.12), s * 0.02, s * 0.03, thin);
    beam(m, p(s * 0.04, h * 0.92), p(R * 1.02, h * 0.44, 0.12), s * 0.02, s * 0.03, thin);
    if (o.hold ?? true) m.hold(p(s * 0.12, h * 0.4), p(R, h * 0.78, 0.1), 'cable');
  }
  mid.push(mid[0]);
  for (let k = 0; k < 3; k++) tube(m, mid.map(([a, b, c]): P => [a, b + (k - 1) * s * 0.03, c]), s * 0.016, deco({ tex: 'twist', uv: 0.6, tint: o.tint ?? threads[0] }), { n: 4, caps: false });
}
/** Centre at (x,y,z); turns in the plane facing `yaw`. */
export function pulley(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; rope?: number; hang?: number } = {}) {
  const R = s / 2,
    w = s * 0.12,
    n = 14;
  m.at(x, y, z, o.yaw ?? 0, () => {
    tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => {
      turned(m, 0, -w / 2, 0, [[0, R], [w * 0.22, R], [w * 0.36, R * 0.9], [w * 0.64, R * 0.9], [w * 0.78, R], [w, R]], n, { ...turnedWood, solid: 'wood' }, { cap: { ...turnedWood, tint: shade(hue.beech, 0.7) } });
      turned(m, 0, -w * 0.8, 0, [[0, R * 0.2], [w * 1.6, R * 0.2]], 8, { tex: 'brass', tint: hue.brass, solid: false, cell: 99 });
    });
    // Spokes painted as holes: five, evenly.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau;
      for (const f of [-1, 1]) m.at(Math.sin(a) * R * 0.54, Math.cos(a) * R * 0.54, f * (w / 2 + 0.012), 0, () => m.poly(Array.from({ length: 7 }, (_, k): P => [Math.sin((-f * k * tau) / 7) * R * 0.19, Math.cos((-f * k * tau) / 7) * R * 0.19, 0]), deco({ tint: 0x24170c })));
    }
    for (const f of [-1, 1]) beam(m, [0, -R * 0.24, f * (w * 0.9)], [0, R * 1.24 + (o.hang ?? 0), f * (w * 0.9)], R * 0.24, w * 0.3, deco(wood));
    if (o.rope) for (const q of [-1, 1]) tube(m, [[q * R * 0.95, 0, 0], [q * R * 0.95, -o.rope * (q > 0 ? 1 : 0.8), 0]], 0.05, deco({ tex: 'twist', tint: hue.dust }), { n: 5, hold: 'pole' });
  });
}
/** Boards with daylight between: bottom middle at (x,y,z), facing +z, the light behind. */
export function slats(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; gap?: number; every?: number; color?: number; power?: number; reach?: number } = {}) {
  const every = o.every ?? 1.1,
    gap = o.gap ?? 0.16,
    n = Math.max(1, Math.round(w / every)),
    c = chance(m, x, y, z),
    color = o.color ?? hue.day;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.quad([-w / 2, 0, -0.2], [w / 2, 0, -0.2], [w / 2, h, -0.2], [-w / 2, h, -0.2], { tint: color, glow: 1, solid: 'wood', cell: 99 });
    for (let i = 0; i < n; i++) {
      const g = gap * (0.5 + c()),
        X = ((i + 0.5) / n - 0.5) * w,
        ww = w / n - g;
      m.box(X, 0, -0.06, ww, h * (c() < 0.12 ? 0.6 + c() * 0.3 : 1), 0.12, { ...wall, cell: 3, tint: shade(hue.rack, 0.72 + c() * 0.2) }, 'nb');
    }
    for (const q of [0.18, 0.82]) m.box(0, h * q, 0.06, w, 0.26, 0.14, deco({ ...wood, solid: false, tint: shade(hue.rack, 0.8) }), 'n');
    const k = Math.max(1, Math.round(w / 7));
    for (let i = 0; i < k; i++) {
      const X = ((i + 0.5) / k - 0.5) * w;
      m.lamp(X, h * 0.45, 2.2, color, o.reach ?? 13, o.power ?? 1.5);
      r?.mark?.('shaft', X, h * 0.8, 0.2);
    }
  });
}
/** Its floor's middle at (x,y,z); the way in faces +z. */
export function lift(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { yaw?: number; shaft?: number } = {}) {
  const w = 3,
    h = 3.2,
    b = deco({ tex: 'brass', tint: hue.brass });
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -0.2, 0, w, 0.2, w, { ...wood }, '', floor);
    m.box(0, h, 0, w + 0.2, 0.2, w + 0.2, wood, '');
    for (const s of [-1, 1]) for (const t of [-1, 1]) m.box((s * w) / 2, 0, (t * w) / 2, 0.14, h, 0.14, { ...wood, tint: shade(hue.rack, 1.2) }, 'tb');
    for (const [px, pz, yaw] of [[-w / 2, 0, Math.PI / 2], [w / 2, 0, -Math.PI / 2], [0, -w / 2, 0]] as const) {
      m.at(px, 0, pz, yaw, () => {
        m.box(0, 0, 0, w - 0.1, 0.9, 0.08, { ...wood }, 'b');
        for (let i = 0; i < 9; i++) m.bar([(i / 8 - 0.5) * (w - 0.3), 0.9, 0], [(i / 8 - 0.5) * (w - 0.3), h, 0], 0.022, b, 3);
        m.clip(0, 0.9, 0, w, h - 0.9, 0.08, 'metal');
      });
    }
    sign(m, 0, h - 0.62, w / 2 + 0.08, 1.4, 0.4, 0, { tex: 'label', tint: hue.brass });
    m.box(0, h - 0.7, w / 2, w, 0.56, 0.1, deco({ ...wood, solid: false }));
    for (const s of [-0.5, 0.5]) tube(m, [[s, h + 0.2, 0], [s, h + (o.shaft ?? 8), 0]], 0.05, deco({ tex: 'twist', tint: hue.dust }), { n: 5 });
    lamp(m, r, 0, h, 0, { drop: 0.5, color: hue.lamp, reach: 8 });
    r?.mark?.('lift', 0, 0, 0);
  });
}
/** Paper tubes standing in a loose group `wide` across; `row` lines them up by size instead, from x to x+wide. */
export function quills(m: Mason, x: number, y: number, z: number, o: { n?: number; wide?: number; size?: number; row?: boolean; solid?: boolean } = {}) {
  const r = chance(m, x, y, z),
    n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const s = (o.size ?? 0.9) * (o.row ? 0.35 + (i / n) * 0.9 : 0.5 + r() * 0.8),
      a = r() * tau,
      q = Math.sqrt(r()) * (o.wide ?? 1.6) * 0.5,
      [px, pz] = o.row ? [((i + 0.5) / n - 0.5) * (o.wide ?? n * 0.7), (r() - 0.5) * 0.12] : [Math.sin(a) * q, Math.cos(a) * q],
      flat = !o.row && r() < 0.3,
      tint = pick(r, [0xe6d2a4, 0xc99a6c, 0xd8c6b0]),
      make = () => {
        turned(m, 0, 0, 0, [[0, s * 0.24], [s, s * 0.15]], 8, { tex: 'plaster', tint, cell: 99, solid: (o.solid ?? s > 1) ? 'cork' : false }, { caps: false });
        turned(m, 0, 0, 0, [[0, s * 0.21], [s, s * 0.125]], 8, deco({ tint: 0x3a2716 }), { caps: false, inner: true });
        turned(m, 0, s * 0.12, 0, [[0, s * 0.237], [s * 0.16, s * 0.222]], 8, deco({ tex: 'wound', uv: 0.6, tint: pick(r, threads) }), { caps: false });
      };
    if (flat) tilted(m, x + px, y + s * 0.2, z + pz, r() * tau, 1.52, 0, make);
    else m.at(x + px, y, z + pz, 0, make);
  }
}
/** Line from a to b with pegs, down below it `feathers` caught on the wall or floor behind. */
export function roost(m: Mason, a: P, b: P, o: { sag?: number; pegs?: number; feathers?: number } = {}) {
  const line = sag(a, b, o.sag ?? dist(a, b) * 0.03, 10),
    r = chance(m, ...a);
  tube(m, line, 0.055, deco({ tex: 'twist', uv: 0.5, tint: threads[2] }), { n: 5, hold: 'cable' });
  for (let i = 0; i < (o.pegs ?? Math.round(dist(a, b) / 1.3)); i++) {
    const p = pick(r, line.slice(1, -1));
    m.at(p[0] + (r() - 0.5) * 0.8, p[1] - 0.12, p[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => m.box(0, 0, 0, 0.07, 0.24, 0.09, deco(turnedWood)));
  }
  for (let i = 0; i < (o.feathers ?? 3); i++) {
    const p = mixP(a, b, r());
    m.card(p[0], p[1] - 0.5 - r() * 0.5, p[2] + 0.04, 0.16, 0.5, r() * 3, { tex: 'feather', tint: pick(r, [0x9a8468, 0x6f5a48, 0xd8c4a0]), cell: 99 });
  }
}
/** Grating with warm air coming up through it, `high` metres of it. */
export function vent(m: Mason, x: number, y: number, z: number, w: number, high: number) {
  m.quad([x - w / 2, y + 0.03, z + w / 2], [x + w / 2, y + 0.03, z + w / 2], [x + w / 2, y + 0.03, z - w / 2], [x - w / 2, y + 0.03, z - w / 2], { tint: 0x140c06, solid: false, cell: 99 });
  m.quad([x - w / 2, y + 0.06, z + w / 2], [x + w / 2, y + 0.06, z + w / 2], [x + w / 2, y + 0.06, z - w / 2], [x - w / 2, y + 0.06, z - w / 2], { tex: 'grate', tint: 0xa88c60, solid: 'grate', cell: 3 });
  for (const s of [-1, 1]) (m.box(x + (s * w) / 2, y, z, 0.2, 0.14, w + 0.2, { ...wood }, 'b'), m.box(x, y, z + (s * w) / 2, w + 0.2, 0.14, 0.2, { ...wood }, 'b'));
  m.lamp(x, y + 0.5, z, 0xff9a4a, w * 1.8, 0.9);
  m.zone('updraft', x, y, z, w, high, w);
}
/** A plank gone from a wall that faces +z: the hole is bright with fog, for looking out of. */
export function gap(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; color?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.quad([-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03], { tint: o.color ?? hue.day, glow: 0.9, solid: false, cell: 99 });
    const r = chance(m, 0, 0, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.tri([(s * w) / 2 - s * 0.02, h * (i / 4), 0.05], [(s * w) / 2 - s * (0.06 + r() * 0.22), h * ((i + 0.4 + r() * 0.3) / 4), 0.05], [(s * w) / 2 - s * 0.02, h * ((i + 1) / 4), 0.05], deco({ ...wood, double: true }));
    m.lamp(0, h / 2, 1.5, o.color ?? hue.day, 9, 1.4);
  });
}
/** Mid-size clusters, `s` metres across. */
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'bobbins' | 'bench' | 'baskets' | 'winding', o: { s?: number; yaw?: number } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 51);
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'bobbins') {
      bobbin(m, -s * 0.22, 0, 0, s * 0.62, { tint: threads[0] });
      bobbin(m, s * 0.14, 0, -s * 0.2, s * 0.4, { tint: pick(c, threads), loose: true });
      bobbin(m, s * 0.2, 0, s * 0.22, s * 0.36, { lie: true, yaw: 0.5, tint: threads[2], full: 0.5 });
      bobbin(m, -s * 0.05, 0, s * 0.36, s * 0.2, { tint: threads[3] });
    } else if (kind === 'bench') {
      m.box(0, 0.72, 0, s * 0.8, 0.1, s * 0.3, wood);
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * s * 0.36, 0, b * s * 0.11, 0.12, 0.72, 0.12, deco(wood), 'tb');
      for (let i = 0; i < 4; i++) bobbin(m, (i / 3 - 0.5) * s * 0.6, 0.82, (c() - 0.5) * s * 0.14, 0.3 + c() * 0.3, { tint: pick(c, threads), solid: false, n: 7 });
      m.box(-s * 0.1, 0, s * 0.34, 0.5, 0.46, 0.4, { ...wood, cell: 99 }, 'b');
      lamp(m, r, s * 0.36, 0.82, 0, { kind: 'post', h: 0.9, size: 0.7, color: hue.lamp, reach: 8 });
    } else if (kind === 'baskets') {
      clutter(m, 0, 0, 0, 0, ['basket', 'reel', 'crate', 'basket', 'sack'], { tint: 0xc09a68, wide: s * 0.8, n: 5 });
      clutter(m, s * 0.05, 0, -s * 0.28, 0.2, ['crate', 'crate', 'reel'], { tint: 0xa8845a, wide: s * 0.5, n: 3 });
      quills(m, s * 0.36, 0, -s * 0.1, { n: 3, wide: s * 0.2, size: 0.8 });
    } else {
      swift(m, 0, 0, 0, s * 0.8, { hold: false });
      bobbin(m, s * 0.5, 0, s * 0.2, s * 0.34, { tint: threads[0] });
      sheet(m, [s * 0.38, s * 0.45, 0], [s * 0.38, s * 0.45, 0.02], [s * 0.5, s * 0.3, s * 0.2], [s * 0.5, s * 0.3, s * 0.22], 2, { bars: false, tint: threads[0] });
    }
  });
}
export const light = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: Parameters<typeof lamp>[5] = {}) => lamp(m, r, x, y, z, { color: hue.lamp, tint: 0x7a5c38, ...o });
