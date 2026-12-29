/**
 * The Red Room: a red that has been used so often it has gone black. The only light is one round drain in the middle of the floor and what it throws into
 * the steam, so that whatever stands on it stands there as a shape cut out; everything that hangs or holds the roof up is a shadow in front of that. When
 * the drain has been opened the light goes with it, and what is left is a pale room with a wine line round it.
 *
 * Both rooms are laid stone for stone alike, in the same order: only colours, lamps, halos and mist may ask which of the two it is. drain.ts goes from one to
 * the other while the hero stands in it, and says so in the console if they no longer match. (`node tools/underloom/room.mjs` can't tell.)
 *
 * 44 x 24 x 44. Galleries at 18 and 12; the floor is Master Murrey's, fifteen metres round (-2, 0, 0), and there is nothing on it to trip over.
 */
import type { Shape } from '../../types';
import { bay, colonnade, pale, paving, stone } from './bones';
import { c, d, deco, drained, flight, floor, piers, portal, rail, roof, shelf, shell, steamMain, tau, type Coat, type Mason, type P } from './cellar';
import { skin, smooth } from './skin';
import { arcade, blend, flat, shapes, steam, type Tone } from './steam';
import { redWork } from './work';

const [X, Z, R] = [-2, 0, 4.1];
const RED = 0xff3a24;
/** Embers at the foot of every wall, and soot by the time it is overhead. */
const lit: Tone = (x, y, z) => {
  const mid = 1 - Math.min(1, Math.min(Math.abs(x - X), Math.abs(z)) / 22),
    up = y / (13 + 6 * mid * mid);
  // The foot of each bay catches the vat. The upper steam takes
  // the cold light of the vault, behind his black ears and paddle.
  const wash = Math.min(1, Math.max(0, (up - 0.08) * 2.7));
  return up < 0.49 ? blend(0xb42e22, 0x3b4666, wash) : blend(0x3b4666, 0x15132c, Math.min(1, (up - 0.49) * 1.7));
};
/** The same steam by daylight, and as far up as he let it rise the wall has kept the colour. */
const drainedTone: Tone = (x, y, z) => {
  const mid = 1 - Math.min(1, Math.min(Math.abs(x - X), Math.abs(z)) / 22),
    up = Math.min(1, y / 18),
    air = blend(blend(0x71636e, 0xdabfa6, 0.2 + mid * 0.74), 0x635970, up * 0.74);
  return y < 3 ? blend(0xc83e3a, air, 0.08) : air;
};
/** The circular drying rack over his head. The gaps are as important
 * as the lengths still on it. He can see the high doors from the drain.
 * Keep the rows identical when the light goes down. */
function rack(m: Mason, vault: (x: number, z: number) => number, low: boolean) {
  const metal: Coat = { tex: 'iron', solid: 'metal', tint: low ? 0x665054 : 0x451d25, cell: 1.4, glow: 0.27 },
    brass = deco({ tex: 'stainedcopper', tint: low ? 0xcc9368 : 0xff834c, glow: low ? 0.42 : 0.84 }),
    point = (a: number, y: number, r: number): P => [X + r * Math.sin(a), y, Z + r * Math.cos(a)];
  const h = 16.8, size = 5.62;
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48, b = (i + 1) * tau / 48;
    m.bar(point(a, h, size), point(b, h, size), 0.2, metal, 10);
    m.bar(point(a, h - 0.35, size), point(b, h - 0.35, size), 0.083, brass, 6);
    if (i % 4) continue;
    const [x, , z] = point(a, h, size);
    m.bar([x, h - 0.47, z], [x, h + 0.27, z], 0.16, brass, 8);
    if (i % 8 === 0) {
      const top = vault(x, z);
      m.bar([x, h, z], [x, top + 0.1, z], 0.095, metal, 7);
      m.bar([x, top - 0.56, z], [x, top, z], 0.26, brass, 8);
    }
    if (i === 36 || i === 28) continue;
    const drop = Math.max(3.1, 5.6 + 2 * Math.sin(a * 3 + 1.6) + 1.4 * Math.cos(a * 5));
    const rows = [0, 0.12, 0.24, 0.35, 0.5, 1, 1.65, 2.12, 2.46, ...[0.28, 0.58, 0.82, 1].map(k => 2.46 + (drop - 2.46) * k)].map(v =>
      Array.from({ length: 14 }, (_, j): P => {
        const u = j / 13, t = 1 - v / drop, fold = Math.sin(u * 16 + a + t) * 0.19;
        return point(a + 0.045 + u * 0.414, h - drop + v + t * 0.34 * Math.sin(u * 4 + a), size + t * fold - t * t * 0.44);
      }));
    const edge = new Set([...rows[1], ...rows[3]]);
    skin(m, rows, { tex: 'loomlinen', solid: 'cloth', double: true }, (p, n) => {
      const k = 1 - smooth(0.35, drop, p[1] - h + drop),
        fold = 0.5 + 0.48 * (Math.cos(a) * n[0] - Math.sin(a) * n[2]),
        body = low ? blend(0x977872, 0xf3dbb0, fold) : blend(0x280f20, 0x842b3e, fold);
      return [edge.has(p) ? (low ? 0xe3be90 : 0xff9556) : blend(body, low ? 0xa02d46 : 0xff4023, k * (0.44 + 0.42 * fold)), low ? 0.38 : 0.5 + 0.5 * k];
    }, { uv: (x, y) => [x * 0.06, rows[y][0][1] / 3] });
    for (let j = 1; j < rows[0].length; j++) m.bar(rows[0][j - 1], rows[0][j], 0.042, brass, 5);
  }
}
export const redroom: Shape = (m, r) => {
  const low = drained(r),
    tone = low ? drainedTone : lit,
    dark = (tint: number, k = 0.5) => (low ? tint : blend(tint, 0x3a2024, k)),
    wall: Coat = { ...stone, tint: dark(0xb4b8b2, 0.6) };
  shell(m, r, { spring: 15.4, half: { ...stone, tint: dark(0xb0b6b0, 0.62), glow: low ? 0.3 : 0.04, foot: 0, cell: 4 }, wall: { ...wall, cell: 9 }, floor: { ...floor, tint: low ? 0xb4aeac : 0xa08c88, cell: 2.8 } });
  // As far as one can touch it, brick; over that, what the drain does to the air.
  const far = {} as Record<'n' | 's' | 'e' | 'w', ReturnType<typeof shapes>>;
  for (const s of ['n', 's', 'e', 'w'] as const) {
    steam(m, r, s, tone, { y0: 0.02, y1: 3, w: 4.4, h: 1.5, on: { ...stone, solid: false, foot: 0, cell: 99 }, glow: low ? 0.6 : 0.5 });
    steam(m, r, s, tone, { y0: 3, y1: 23.3, w: 4.4, h: 1.9, smooth: true });
    far[s] = shapes(m, r, s, 1, 0.03, true);
  }
  // Behind the wall there is another room like this one, and one behind that: he had them all, once.
  const dim = (s: 'n' | 's' | 'e' | 'w', k: number) => (u: number, y: number) => {
    const [x, z] = s === 'n' ? [u, -21] : s === 's' ? [-u, 21] : s === 'e' ? [21, u] : [-21, -u];
    return blend(tone(x, y, z), low ? 0x5c6a6e : 0x0c0d20, k);
  };
  for (const s of ['e', 's'] as const) {
    far[s].band(arcade([-20, -14.4, -8.8, -3.2, 2.4, 8, 13.6, 19.2], 0.8, 3, 7.4, 11), dim(s, 0.2), 4);
    far[s].band(arcade([-23, -12, -1, 10, 21], 1.9, 3, 9.6, 17.6), dim(s, 0.42), 5);
  }
  for (const s of ['n', 'w'] as const) far[s].band(arcade([-23, -13, -3, 7, 17], 1.7, 3, 6.6, 11), dim(s, 0.36), 4);

  // The vaults go up out of the light, and the four piers stand in front of it.
  const vault = roof(m, r, 15.4, { coat: { ...stone, tint: dark(0xaab0aa, 0.7), foot: 0, cell: 4 }, paint: (x, y, z) => ({ tint: blend(tone(x, y - 3, z), dark(0xb4bab4, 0.8), 0.35), glow: low ? 0.5 : 0.35 }) });
  piers(m, r, 15.4, () => 0, { coat: { ...stone, tint: dark(0xc4c8c2, 0.42), glow: low ? 0.12 : 0.03 } });
  rack(m, vault, low);

  /* In at the top, and down along two walls to a floor with nothing on it. */
  const o = { coat: { ...stone, tint: dark(0xbcc1ba), cell: 2 }, top: { ...pale, tint: dark(0xffc594, 0.36), cell: 2, glow: 0.27 }, edge: low ? 0xd3a473 : 0xff673a };
  shelf(m, [-19.8, 18, 2], [-19.8, 18, -4], 3.2, { ...o, hold: 'l' });
  // A single taut wire on the two overlooks. Looking across it from
  // either high door one sees the hems hanging over the drain.
  const wire = (x: number, y: number, z: number, dx: number, dz: number, n: number) => {
    const at = (i: number, h: number): P => [x + dx * i / n, y + h, z + dz * i / n];
    const iron: Coat = { tex: 'iron', tint: 0x664440, solid: 'metal', glow: 0.32 };
    m.bar(at(0, 0.74), at(n, 0.74), 0.026, iron, 5);
    for (let i = 0; i <= n; i++) {
      m.bar(at(i, 0), at(i, 0.78), 0.036, iron, 6);
      m.bar(at(i, 0.71), at(i, 0.82), 0.061, deco({ tint: o.edge, glow: 0.88 }), 8);
    }
  };
  wire(-18.3, 18, 1.9, 0, -5.8, 2);
  flight(m, [-19.8, 12, -15.4], [-19.8, 18, -4], 3.2, { ...o, rail: 'l' });
  shelf(m, [-19.8, 12, -15.4], [-19.8, 12, -21.4], 3.2, { ...o, rail: '' });
  shelf(m, [-18.2, 12, -19.8], [-4.4, 12, -19.8], 3.2, { ...o, hold: 'l' });
  wire(-18.2, 12, -18.3, 13.8, 0, 5);
  flight(m, [17.4, 0, -19.8], [-4.4, 12, -19.8], 3.2, { ...o, rail: 'l' });
  // The two ends of the galleries that ended in air.
  rail(m, [-21.3, 18, 1.86], [-18.45, 18, 1.86]);
  rail(m, [-18.34, 12, -18.1], [-18.34, 12, -15.7]);
  colonnade(m, r, 'n', { at: [-4.6, 0, 4.6, 9.2, 13.8], base: (u) => Math.min(12, Math.max(0, ((17.4 - u) / 21.8) * 12)), tone, far: far.n, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3.4 });
  colonnade(m, r, 'w', { at: [4.4, 7.72, 11.04, 14.36, 17.68, 21], base: (u) => Math.min(18, Math.max(12, 18 - ((u - 4) / 11.4) * 6)), tone, far: far.w, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3 });

  colonnade(m, r, 'n', { at: [-21.05, -16.6, -12.4], base: () => 12, tone, far: far.n, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3.2 });

  // Steam behind the little windows of the stair. The tall arcades of the court stop at the landing.
  const mist = (a: P, b: P) => {
    const high = ([x, y, z]: P): P => [x, y + 2.06, z];
    const foot = (p: P) => blend(tone(...p), dark(0x874e57), 0.34);
    m.quad(a, b, high(b), high(a), flat(0), undefined, { tint: [foot(a), foot(b), tone(...high(b)), tone(...high(a))] });
  };
  mist([-21.334, 18.38, -4.6], [-21.334, 12.61, -15.4]);
  mist([-21.334, 12.61, -15.4], [-21.334, 12.61, -21.24]);
  mist([-21.2, 12.76, -21.33], [-12.54, 12.76, -21.33]);

  // The porch stands on two arches. The springers disappear into the wine line below.
  const pier = deco({ ...stone, solid: false, tint: dark(0x9d8782), glow: 0.18 });
  m.box(-12.92, 10.68, -21.01, 16.56, 0.78, 0.72, pier);
  for (const x of [-21, -12.8, -4.7]) {
    m.box(x, 0, -21.04, 0.78, 11.8, 0.8, pier);
    m.box(x, 7.6, -21, 1.02, 0.34, 0.94, { ...pier, tex: 'slab' });
  }
  for (const x of [-16.9, -8.75]) {
    const point = (i: number, top: boolean): P => [x - 3.76 * Math.cos(i * Math.PI / 12), top ? 11.94 : 7.82 + 3 * Math.sin(i * Math.PI / 12), -20.74];
    for (let i = 0; i < 12; i++) m.quad(point(i, false), point(i + 1, false), point(i + 1, true), point(i, true), pier);
  }

  // Round both high doors there is a wall.
  const walled = { tint: dark(0xa2a8a2, 0.4), haze: low ? 0.62 : 0.8 };
  bay(m, r, 'dy-13', tone, { ...walled, to: [-5.4, 4.7], ends: 'l' });
  bay(m, r, 'dy-16', tone, { ...walled, to: [-12.7, -4.3], arch: false });

  /* The drain: flush with the floor, a ring of worn stone round it, and a groove to it from each corner. */
  c.turned(m, X, 0, Z, [[0.004, R + 0.9], [0.022, R + 0.8], [0.022, R], [0.012, R]], 28, { ...paving, tint: dark(0xc8ccc6, 0.2), cell: 2 }, { caps: false });
  // In rings, so that the light can go down in the middle of it. Without its light one sees that it is deep.
  const on = (k: number, i: number): P => [X + Math.sin((i / 28) * tau) * R * k, 0.014, Z + Math.cos((i / 28) * tau) * R * k];
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 28; i++) {
      const [far_, near] = [1 - k / 6, 1 - (k + 1) / 6],
        deep = (t: number) => ({ tint: blend(0x141014, 0x453a3e, t * t), glow: 0.3 });
      m.quad(on(far_, i), on(far_, i + 1), on(near, i + 1), on(near, i), flat(RED, 1), undefined, low ? { tint: [deep(far_).tint, deep(far_).tint, deep(near).tint, deep(near).tint], glow: [0.3, 0.3, 0.3, 0.3] } : undefined);
    }
  const bar = deco(low ? { tex: 'iron', tint: 0x6a6e70 } : { tex: 'iron', tint: 0x3a1216, glow: 0.4 });
  for (const radius of [0.85, 2.7, 4.12, 4.74]) {
    c.turned(m, X, 0.027, Z, [[0, radius + 0.085], [0.02, radius + 0.06], [0.02, radius - 0.06], [0, radius - 0.085]], 48, { ...bar, tint: low ? 0x7d5e49 : 0x6e2a24 }, { caps: false });
  }
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24;
    c.turned(m, X + 4.46 * Math.sin(a), 0.02, Z + 4.46 * Math.cos(a), [[0, 0.11], [0.06, 0.09]], 6, deco({ tex: 'stainedcopper', tint: low ? 0x916945 : 0xff9250, glow: 0.65 }));
  }
  for (let i = -5; i <= 5; i++) m.box(X + i * 0.72, 0.014, Z, 0.11, 0.013, 2 * Math.sqrt(R * R - (i * 0.72) ** 2) - 0.02, bar, 'bns');
  for (const [x, z] of [[-16, 14], [14, 14], [14, -10], [-16, -10]] as const) {
    d.floorGrate(m, r, x, 0, z, 3.4, 3.4, { power: 1.2, color: RED, out: low });
    r.mark('grate', x, 0, z);
    const [dx, dz] = [x - X, z - Z],
      l = Math.hypot(dx, dz),
      [ux, uz, a, e] = [dx / l, dz / l, R + 1, l - 2.3],
      w = 0.13,
      p = (t: number, s: number, y: number): P => [X + ux * t - uz * s, y, Z + uz * t + ux * s];
    for (const [k, y, coat] of [[0.3, 0.008, { ...paving, tint: dark(0x8a9090, 0.3), solid: false }], [w, 0.016, low ? flat(0x6a3438, 0.3) : flat(RED, 0.9)]] as const) m.quad(p(a, k, y), p(a, -k, y), p(e, -k, y), p(e, k, y), { ...coat, double: true, cell: 1.5 } as Coat);
  }

  steamMain(m, r);
  portal(m, r, 'dy-13', { tint: dark(0xc8c8c0, 0.3) });
  portal(m, r, 'dy-16', { tint: dark(0xc8c8c0, 0.3) });
  portal(m, r, 'dy-17', { dye: 'red' });
  r.mark('murrey', X, 0, Z, Math.PI);
  r.mark('temper', X, 0.05, 6);
  if (low) {
    m.lamp(X, 14, Z, 0xeef0ea, 34, 2.6);
    m.lamp(12, 6, 10, 0xe6ebe6, 22, 1.4);
    m.lamp(-10, 6, -10, 0xe6ebe6, 22, 1.2);
    m.lamp(15, 7, -13, 0xe6ebe6, 20, 1.6);
    r.mist(X, 0.2, Z, 30, 4, 30, 0xfadabc, 0.013);
    m.lamp(-8.7, 13.4, -19.2, 0xffcf81, 16, 4);
  } else {
    m.lamp(X, 1.6, Z, RED, 16, 7.6);
    m.lamp(X, 6, Z, 0xffa45e, 21, 5.8);
    m.lamp(X, 11.5, Z, 0xff502d, 19, 5.6);
    // Something to see one's own feet by, up on the galleries.
    m.lamp(-14, 21, -4, 0xff9a78, 13, 1.8);
    m.lamp(-8, 15.4, -15, 0xff9a78, 14, 1.8);
    r.halo(X, 0.4, Z, RED, 8, 0.44, 0.06);
    r.mist(X, 0.1, Z, 26, 8, 26, 0xfb5427, 0.006);
  }
  // The last length, doubled over the pole to dry. The dip in the
  // middle still holds the blackest dye. It clears the aprons below.
  const spindle = deco({ tex: 'iron', tint: low ? 0x625761 : 0x272333, glow: 0.31 }),
    cap = deco({ tex: 'stainedcopper', tint: low ? 0xac8062 : 0xcb7949, glow: 0.52 });
  m.bar([20.46, 14.68, -9.7], [20.46, 14.68, 9.7], 0.24, spindle, 10);
  for (const end of [-1, 1]) {
    m.bar([20.46, 14.68, end * 9.24], [21.5, 14.68, end * 9.24], 0.31, spindle, 8);
    m.bar([20.46, 14.68, end * 8.98], [20.46, 14.68, end * 9.45], 0.4, cap, 12);
  }
  const cloth = (u: number, v: number): P => {
    const sag = 1 - u * u, fold = Math.sin(29 * u + v * 2.8) * 0.16;
    return [20.27 - 0.23 * Math.sin(v * Math.PI) + fold * v,
      14.77 - 5.9 * sag - v * (3.85 + 0.69 * sag) + 0.13 * Math.cos(24 * u) * v,
      u * (8.95 - 0.68 * v)];
  };
  for (let i = 0; i < 56; i++) {
    const a = i / 28 - 1, b = (i + 1) / 28 - 1;
    for (const [from, to, tint, lit] of [[0, 0.2, 0x7b162a, 0.55], [0.2, 0.75, 0xd62623, 0.69], [0.75, 0.79, 0xf67b42, 0.82], [0.79, 0.94, 0x941526, 0.58], [0.94, 1, 0x4f1523, 0.42]]) {
      const k = 0.13 + (1 - a * a) * to * 0.57 + 0.12 * Math.sin(a * 29 + to * 3);
      const face = deco({ tex: 'loomlinen', double: true, tint: blend(low ? 0xf1cbad : tint, low ? 0x814c56 : 0x230e24, k), glow: low ? 0.35 : lit, cell: 99 });
      m.quad(cloth(a, from), cloth(b, from), cloth(b, to), cloth(a, to), face,
        [[a * 3, from * 1.5], [b * 3, from * 1.5], [b * 3, to * 1.5], [a * 3, to * 1.5]]);
    }
    m.bar(cloth(a, 1), cloth(b, 1), 0.045, spindle, 5);
  }
  redWork(m, r, vault);
  m.dye(batch => {
    if (batch.tex !== 'vatbrick') return;
    batch.tex = 'leached';
    for (let i = 0; i < batch.uv.length; i++) batch.uv[i] *= 0.4;
  });
};
