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
import { c, d, deco, drained, flight, floor, piers, portal, rail, roof, shelf, shell, steamMain, tau, type Coat, type P } from './cellar';
import { arcade, blend, flat, shapes, steam, type Tone } from './steam';
import { redWork } from './work';

const [X, Z, R] = [-2, 0, 4.1];
const RED = 0xff3a24;
/** Embers at the foot of every wall, and soot by the time it is overhead. */
const lit: Tone = (x, y, z) => {
  const mid = 1 - Math.min(1, Math.min(Math.abs(x - X), Math.abs(z)) / 22),
    up = y / (13 + 6 * mid * mid);
  return up < 0.35 ? blend(0xd8452c, 0xa83026, up / 0.35) : up < 0.7 ? blend(0xa83026, 0x5c1e20, (up - 0.35) / 0.35) : blend(0x5c1e20, 0x2a1317, (up - 0.7) / 0.5);
};
/** The same steam by daylight, and as far up as he let it rise the wall has kept the colour. */
const drainedTone: Tone = (x, y, z) => {
  const mid = 1 - Math.min(1, Math.min(Math.abs(x - X), Math.abs(z)) / 22),
    up = Math.min(1, y / 18),
    air = blend(blend(0x9aa6a4, 0xccd2ca, 0.35 + mid * 0.65), 0x8d9a9c, up * 0.6);
  return y < 3 ? blend(0xc83e3a, air, 0.08) : air;
};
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
    steam(m, r, s, tone, { y0: 3, y1: 23.3, w: 4.4, h: 1.9 });
    far[s] = shapes(m, r, s);
  }
  // Behind the wall there is another room like this one, and one behind that: he had them all, once.
  const dim = (s: 'n' | 's' | 'e' | 'w', k: number) => (u: number, y: number) => {
    const [x, z] = s === 'n' ? [u, -21] : s === 's' ? [-u, 21] : s === 'e' ? [21, u] : [-21, -u];
    return blend(tone(x, y, z), low ? 0x5c6a6e : 0x1c0e12, k);
  };
  for (const s of ['e', 's'] as const) {
    far[s].band(arcade([-20, -14.4, -8.8, -3.2, 2.4, 8, 13.6, 19.2], 0.8, 3, 7.4, 11), dim(s, 0.2), 4);
    far[s].band(arcade([-23, -12, -1, 10, 21], 1.9, 3, 9.6, 17.6), dim(s, 0.42), 5);
  }
  for (const s of ['n', 'w'] as const) far[s].band(arcade([-23, -13, -3, 7, 17], 1.7, 3, 6.6, 11), dim(s, 0.36), 4);

  // The vaults go up out of the light, and the four piers stand in front of it.
  const vault = roof(m, r, 15.4, { coat: { ...stone, tint: dark(0xaab0aa, 0.7), foot: 0, cell: 4 }, paint: (x, y, z) => ({ tint: blend(tone(x, y - 3, z), dark(0xb4bab4, 0.8), 0.35), glow: low ? 0.5 : 0.35 }) });
  piers(m, r, 15.4, () => 0, { coat: { ...stone, tint: dark(0xc4c8c2, 0.42), glow: low ? 0.12 : 0.03 } });

  /* In at the top, and down along two walls to a floor with nothing on it. */
  const o = { coat: { ...stone, tint: dark(0xbcc1ba), cell: 4 }, top: { ...pale, tint: dark(0xc3c6bf, 0.4), cell: 4 } };
  shelf(m, [-19.8, 18, 2], [-19.8, 18, -4], 3.2, { ...o, hold: 'l', rail: 'r' });
  flight(m, [-19.8, 12, -15.4], [-19.8, 18, -4], 3.2, { ...o, rail: 'l' });
  shelf(m, [-19.8, 12, -15.4], [-19.8, 12, -21.4], 3.2, { ...o, rail: '' });
  shelf(m, [-18.2, 12, -19.8], [-4.4, 12, -19.8], 3.2, { ...o, hold: 'l', rail: 'r' });
  flight(m, [17.4, 0, -19.8], [-4.4, 12, -19.8], 3.2, { ...o, rail: 'l' });
  // The two ends of the galleries that ended in air.
  rail(m, [-21.3, 18, 1.86], [-18.45, 18, 1.86]);
  rail(m, [-18.34, 12, -18.1], [-18.34, 12, -15.7]);
  colonnade(m, r, 'n', { at: [-4.6, 0, 4.6, 9.2, 13.8], base: (u) => Math.min(12, Math.max(0, ((17.4 - u) / 21.8) * 12)), tone, far: far.n, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3.4 });
  colonnade(m, r, 'w', { at: [4.4, 8.1, 11.8, 15.5], base: (u) => Math.min(18, Math.max(12, 18 - ((u - 4) / 11.4) * 6)), tone, far: far.w, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3 });

  colonnade(m, r, 'n', { at: [-20.8, -16.6, -12.4], base: () => 12, tone, far: far.n, tint: dark(0xa2a8a2), dusk: low ? undefined : 0x120a0e, high: 3.2 });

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
    r.mist(X, 0.2, Z, 30, 7, 30, 0xd8dcd6, 0.03);
  } else {
    m.lamp(X, 1.6, Z, RED, 24, 5);
    m.lamp(X, 6, Z, 0xff6a48, 30, 2);
    // Something to see one's own feet by, up on the galleries.
    m.lamp(-14, 21, -4, 0xff9a78, 13, 1.8);
    m.lamp(-8, 15.4, -15, 0xff9a78, 14, 1.8);
    r.halo(X, 0.4, Z, RED, 6, 0.2, 0.06);
    r.mist(X, 0.1, Z, 26, 8, 26, 0xff4a30, 0.012);
  }
  redWork(m, r, vault);
};
