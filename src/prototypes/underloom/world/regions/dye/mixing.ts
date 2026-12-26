/**
 * The Mixing Floor: a hall of nothing but steam and pale stone, and through it, no wider than a hand, one line of red, one of yellow and one of blue. They
 * come out of three painted doors, over your head, down three pipes and along the floor to one drain, and what goes down that is plum. The great vat has the
 * west end; its rim is the way down from the galleries.
 *
 * 56 x 32 x 48. Galleries at 24, 18 and 14, the rim at 7, the drain at (14, 0, 2).
 */
import type { Shape } from '../../types';
import { bay, blind, colonnade, pale, stone } from './bones';
import { d, drained, eye, flight, floor, launder, piers, portal, rail, roof, shelf, shell, shade, steamMain, tap, tub, type Coat, type Dye, type Mason, type P, type Side } from './cellar';
import { gutters, mixingDress, PLUM, RIBBON } from './dress';
import { arcade, blend, shapes, steam, type Tone } from './steam';

const RIM = 7,
  LEVEL = 6.2;
/** Three colours that lie side by side in it and won't be one. */
const bands = [['blue', -23.4, -7], ['yellow', -7, 9], ['red', 9, 23.4]] as const satisfies readonly (readonly [Dye, number, number])[];
const over = (z: number) => RIBBON[z < -7 ? 'blue' : z < 9 ? 'yellow' : 'red'];

const FLOOR = 0xaeb2ae;
/** What the floor remembers: how far each of them got when the vat was let go, darkest where it stood last, and round the drain what they came to. */
function stained(m: Mason) {
  const S = 0.8,
    uv = 2.4,
    // The same every time, and never straight.
    rough = (x: number, z: number) => Math.sin(x * 0.9 + z * 0.37) * 0.5 + Math.sin(z * 1.3 - x * 0.6 + 2) * 0.35 + Math.sin((x + z) * 2.3) * 0.18,
    lines = gutters.map(([dye, pts]) => ({ dye, pts: dye === 'red' ? [[2.2, 0, 15.6] as P, ...pts] : dye === 'yellow' ? [[22.4, 0, 11.4] as P, ...pts] : pts })),
    off = (x: number, z: number, pts: P[]) =>
      Math.min(...pts.slice(1).map((e, i) => {
        const a = pts[i],
          [dx, dz] = [e[0] - a[0], e[2] - a[2]],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t);
      })),
    at = (x: number, z: number): [tint: number, k: number] => {
      let tint = FLOOR,
        most = 0;
      for (const { dye, pts } of lines) {
        const q = 1 - off(x, z, pts) / (4.6 + rough(x, z) * 1.5);
        if (q <= 0) continue;
        const k = Math.min(1, 0.4 + q * 0.95);
        tint = blend(tint, shade(RIBBON[dye], 0.94), k);
        most = Math.max(most, k);
      }
      const q = 1 - Math.hypot(x - 14, z - 2) / (6 + rough(z, x));
      if (q > 0) (tint = blend(tint, PLUM, Math.min(1, 0.25 + q * 1.6))), (most = 1);
      return [tint, most];
    };
  for (let x = -4; x < 27.3; x += S)
    for (let z = -23.2; z < 23.3; z += S) {
      const q = [[x, z + S], [x + S, z + S], [x + S, z], [x, z]] as const,
        c = q.map(([a, b]) => at(a, b));
      if (c.every(([, k]) => !k)) continue;
      m.quad(...(q.map(([a, b]) => [Math.min(a, 27.35), 0.012, Math.min(b, 23.35)]) as [P, P, P, P]), { ...floor, solid: false, cell: 99, tint: FLOOR, glow: 0.1 }, q.map(([a, b]) => [a / uv, -b / uv] as [number, number]), { tint: c.map(([t]) => t) });
    }
}

export const mixing: Shape = (m, r) => {
  const low = drained(r);
  /** Palest across from wherever one stands, slate in the corners and overhead; and over the vat the air has caught a little of what lies in it. */
  const tone: Tone = (x, y, z) => {
    const side = Math.min(1, Math.min(Math.abs(x) / 27.4, Math.abs(z) / 23.4)),
      up = Math.min(1, Math.max(0, y / 31)),
      air = blend(blend(0xe0e3da, 0x8d9b9d, side ** 3 * 0.8), 0x93a0a4, Math.max(0, up - 0.35) * 1.1),
      vat = low ? 0 : Math.max(0, Math.min(1, (-x - 2) / 10)) * Math.max(0, 1 - Math.max(0, y - LEVEL) / 15) * 0.3;
    // Where the dye stood it has stayed, as far as steam lets stone keep anything.
    if (low && x < -3 && y < LEVEL) return blend(over(z), 0xb4bab6, 0.28);
    return blend(air, over(z), vat);
  };
  const near: Coat = { ...stone, solid: false, foot: 0, cell: 99 };
  shell(m, r, { spring: 22, half: { ...stone, tint: 0xb8beb8, glow: 0.35, foot: 0, cell: 4 }, wall: { ...stone, cell: 9 }, floor: { ...floor, tint: FLOOR, cell: 3 } });
  const far = {} as Record<Side, ReturnType<typeof shapes>>,
    E = 26.8,
    [N, S] = [23.4, 23.4];
  for (const s of ['n', 's', 'e', 'w'] as const) {
    const h = s === 'n' || s === 's' ? 27.4 : 23.4,
      // North and south walls belong to the vat west of its own, and there one looks down on them.
      [a, e] = s === 'n' ? [-0.6, h] : s === 's' ? [-h, 0.6] : [-h, h];
    if (s !== 'w') steam(m, r, s, tone, { x0: a, x1: e, y0: 0.02, y1: 4.4, w: 4.6, h: 2.2, on: near, glow: 0.4 });
    if (s === 'n') steam(m, r, s, tone, { x1: -0.6, y0: 0.02, y1: 4.4, w: 5.4, h: 2.2, on: low ? near : undefined, glow: 0.7 });
    if (s === 's') steam(m, r, s, tone, { x0: 0.6, y0: 0.02, y1: 4.4, w: 5.4, h: 2.2, on: low ? near : undefined, glow: 0.7 });
    if (s === 'w') steam(m, r, s, tone, { y0: 0.02, y1: 4.4, w: 5.4, h: 2.2, on: low ? near : undefined, glow: 0.7 });
    steam(m, r, s, tone, { y0: 4.4, y1: 31.3, w: 5, h: 2.4 });
    far[s] = shapes(m, r, s);
  }
  const dim = (s: Side, k: number) => (u: number, y: number) => {
    const [x, z] = s === 'n' ? [u, -N] : s === 's' ? [-u, S] : s === 'e' ? [E, u] : [-E, -u];
    return blend(tone(x, y, z), 0x5a686c, k);
  };
  // Hall behind hall behind hall, in every wall.
  for (const [s, at, wide] of [['e', [-20, -12, -4, 4, 12, 20], [-26, -9, 8, 25]], ['w', [-20, -12, -4, 4, 12, 20], [-26, -9, 8, 25]], ['n', [-25, -16, -7, 2, 11, 20, 29], [-30, -11, 8, 27]], ['s', [-29, -20, -11, -2, 7, 16, 25], [-27, -8, 11, 30]]] as const) {
    far[s].band(arcade([...at], 1.1, 4.4, 9.4, 14.8), dim(s, 0.14), 5);
    far[s].band(arcade([...wide], 2.3, 4.4, 15, 25.4), dim(s, 0.3), 6);
  }

  roof(m, r, 22, { holes: [[-14, -6, -5, 5]], coat: { ...stone, foot: 0, cell: 4.5 }, paint: (x, y, z) => ({ tint: blend(tone(x, y - 3, z), 0xaab0ac, 0.4), glow: 0.5 }) });
  eye(m, r, [-14, -6, -5, 5], { power: 2.4, color: 0xf6f2e6 });
  piers(m, r, 22, (x) => (x > -6 && x < 0 ? RIM : 0), { coat: { ...stone, tint: 0xb0b6b0, glow: 0.15, cell: 3.6 } });

  /* The vat, and what it has in it. */
  const top: Coat = { ...pale, cell: 3 };
  tub(m, r, { in: [-27.4, -3.35, -23.4, 23.4], sides: 'e', thick: 2.7, rim: RIM, level: LEVEL, dye: 'red', bare: true, coat: { ...stone, cell: 4 }, over: top, gate: { side: 'e', at: -4, w: 5, h: 4.4 } });
  for (const [dye, a, e] of bands) {
    const soft = blend(RIBBON[dye], 0xa8a49e, 0.42),
      sky = blend(RIBBON[dye], 0xe4e6de, 0.62);
    if (!low) r.water(-15.3, LEVEL, (a + e) / 2, 24.2, e - a, LEVEL, soft, { murk: 0.92, foam: true, dye, mirror: sky });
    else r.water(-17 + (dye === 'yellow' ? 5 : 0), 0.34, (a + e) / 2 + (dye === 'yellow' ? 1 : 0), 12, 8, 0.3, soft, { murk: 0.9, dye, mirror: sky });
    m.lamp(-15, low ? 3 : LEVEL + 2.4, (a + e) / 2, blend(RIBBON[dye], 0xffffff, 0.5), 18, 1.5);
  }
  // Its own wall kept all three of them, side by side.
  if (low) for (const [a, e, lo] of [[-23.4, -7, 0], [-7, -6.5, 0], [-6.5, -1.5, 4.4], [-1.5, 9, 0], [9, 23.4, 0]] as const) m.quad([-3.37, lo + 0.01, a], [-3.37, lo + 0.01, e], [-3.37, LEVEL, e], [-3.37, LEVEL, a], { ...stone, solid: false, foot: 0, cell: 4, tint: tone(-4, 3, (a + e) / 2), glow: 0.6 });
  // Nobody has to look at forty-seven metres of wall.
  m.at(-0.65, 0, 0, Math.PI / 2, () => blind(m, [[21, 1.55, 3.6], [16.8, 1.55, 3.6], [12.6, 1.55, 3.6], [8.6, 1.35, 3.6], [-0.9, 1.35, 3.6], [-4.2, 1.2, 3.6]], 0));
  m.at(2.58, 0, 0, Math.PI / 2, () => blind(m, [[-9.6, 0.7, 0.6], [-12.4, 1, 1.6], [-15.6, 1.3, 2.7], [-20.6, 1.6, 4]], 0));

  /* What feeds it: one channel from each door, on its own legs. */
  const ribbon = (dye: Dye) => ({ w: 0.9, fall: 6.4, low, tint: low ? 0x3c383c : RIBBON[dye], coat: { ...stone, cell: 4 }, edge: { ...pale, cell: 4 } });
  launder(m, [[6, 14.6, 24], [6, 14, 13.4], [-3, 13.4, 13.4]], 'red', { ...ribbon('red'), foot: 0, legs: [], every: 10.6 });
  launder(m, [[28, 18.6, 6], [-4.4, 16.9, 6]], 'yellow', ribbon('yellow'));
  launder(m, [[17, 8.3, -24], [17, 8.2, -21.4], [-3.4, 7.7, -21.4]], 'blue', { ...ribbon('blue'), foot: 0, every: 9 });

  /* Down from the vent: the gallery along the east wall, one landing for every painted door. */
  const o = { coat: { ...stone, cell: 5 }, top: { ...pale, cell: 4 } },
    out = { ...o, hold: 'l' as const, rail: 'r' as const };
  shelf(m, [14.4, 24, -21.6], [27.4, 24, -21.6], 3.6, { ...o, hold: 'l', rail: '' });
  rail(m, [14.5, 24, -23.3], [14.5, 24, -19.9]);
  rail(m, [14.62, 24, -19.96], [24, 24, -19.96]);
  flight(m, [25.8, 18, -7.4], [25.8, 24, -19.8], 3.2, { ...o, rail: 'l' });
  shelf(m, [25.8, 18, -7.4], [25.8, 18, -1.6], 3.2, out);
  flight(m, [25.8, 14, 5.4], [25.8, 18, -1.6], 3.2, { ...o, rail: 'l' });
  shelf(m, [25.8, 14, 5.4], [25.8, 14, 23.5], 3.2, out);
  shelf(m, [24.2, 14, 21.8], [12, 14, 21.8], 3.2, out);
  flight(m, [-0.5, 7, 21.8], [12, 14, 21.8], 3.2, { ...o, rail: 'l' });
  flight(m, [0.98, 0, 6], [0.98, 7, 19], 3.2, { ...o, foot: 0, rail: 'l' });
  rail(m, [2.48, 7, 19.15], [2.48, 7, 20.05]);
  shelf(m, [0.98, 7, 19], [0.98, 7, 23.5], 3.2, { ...o, foot: 0 });
  colonnade(m, r, 'e', { at: [-23, -19.4, -15.3, -11.2, -7.02], base: (u) => Math.min(24, Math.max(18, 18 - ((u + 7.4) / 12.4) * 6)), tone, far: far.e, high: 3 });
  colonnade(m, r, 'e', { at: [-1, 3.6, 8.2, 12.8, 17.4, 22], base: (u) => Math.min(18, Math.max(14, 14 + ((5.4 - u) / 7) * 4)), tone, far: far.e, high: 3.2 });
  colonnade(m, r, 's', { at: [-11.6, -7.5, -3.4, 0.7], base: (u) => Math.min(14, Math.max(7, 7 + ((-u + 0.5) / 12.5) * 7)), tone, far: far.s, high: 3.2 });

  // And on the landings, so that one never stands with one's nose to the steam.
  colonnade(m, r, 'n', { at: [22, 26.8], base: () => 24, tone, far: far.n, high: 3 });
  colonnade(m, r, 's', { at: [-26.8, -22.6, -18.4], base: () => 14, tone, far: far.s, high: 3.2 });

  bay(m, r, 'dy-1', tone, { to: [14.2, 22.3], ends: 'l' });
  bay(m, r, 'dy-3', tone, { to: [-18.7, -11.3], arch: false });
  bay(m, r, 'dy-4', tone, { to: [-7.3, -0.7] });

  if (low) stained(m);
  steamMain(m, r);
  for (const [id, dye] of [['dy-3', 'red'], ['dy-4', 'yellow'], ['dy-5', 'blue']] as const) portal(m, r, id, { dye });
  for (const id of ['dy-1', 'dy-6', 'dy-16', 'dy-18']) portal(m, r, id, { lamp: id !== 'dy-18', tint: 0xc8c8c0 });
  tap(m, r, 27.3, 0, -7, -Math.PI / 2);
  // A table, and the flat bit of floor where somebody sets up shop.
  mixingDress(m, r);
  d.nook(m, r, 9, 0, 2, 'tools', { yaw: 0.6 });
  r.mark('stall', 21, 0, 21, Math.PI);
  r.mark('salt', -20, 0.05, 18);

  /* Light: the day over the vat, the steam itself, and one warm breath of plum out of the floor. */
  d.light(m, r, 10, 6.4, -9, { drop: 2, reach: 14, power: 1.4 });
  d.light(m, r, 20, 6, 12, { drop: 2, reach: 14, power: 1.4 });
  m.lamp(12, 20, 0, 0xeef0e8, 38, 3);
  m.lamp(20, 10, -14, 0xeef0e8, 22, 1.4);
  m.lamp(12, 9, 16, 0xeef0e8, 22, 1.4);
  for (const z of [-15, 1]) m.lamp(5, 3.4, z, 0xeef0e8, 13, 1.8);
  if (!low) {
    m.lamp(14, 1.4, 2, 0xff6a96, 13, 4);
    r.halo(14, 0.8, 2, 0xff6a96, 4.4, 0.4, 0.08);
    for (const [w, h, k] of [[3.4, 7, 0.045], [5.4, 11, 0.022], [8.4, 16, 0.012]] as const) r.mist(14, 0.1, 2, w, h, w, 0xe27c9c, k);
  }
  r.mist(12, 0, 0, 28, 5, 42, 0xdfe2da, 0.012);
  r.mist(-15, LEVEL, 0, 24, 7, 44, 0xe8eae2, 0.03);
  for (const [x, z] of [[18, -4], [9, 14], [6, -14]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[20, 4], [8, -4], [22, -18], [12, 9]] as const) r.mark('haunt', x, 0, z);
};
