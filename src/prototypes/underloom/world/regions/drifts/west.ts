/** The west end of the mill: the gate the wool came in by, the mixing floor under its hill of lint, and the warm store beneath, where Wray lives. */
import type { Shape } from '../../types';
import {
  after, along, beam, boards, c, chance, chill, column, columns, dark, deco, duct, flight, gallery, girder, glazing, hump, iron, k, land, lineShaft, mix, old, portal, pressed, rags, ruin, smooth, swell, track, tube, turned, wall, warmth,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { bench, boots, cart, clock, mitts, scales, skep, sprouts, swept, tram } from './dress';

const moss: Coat = { tex: 'slab', tint: 0x7f8a72, solid: 'stone', foot: 0.35 },
  damp: Coat = { tex: 'slab', tint: 0x7d8070, solid: 'stone', foot: 0.55 };

/* ---------- Lint Gate ---------- */
/** A comb as wide as an arch, points down: how you shut a mill against wool. Runs along x, its back at y. */
function portcullis(m: Mason, x: number, y: number, z: number, w: number, teeth: number) {
  m.box(x, y, z, w, 0.7, 0.36, { ...dark, solid: 'metal' });
  m.box(x, y + 0.7, z, w * 0.96, 0.16, 0.5, deco(iron));
  const n = Math.round(w / 0.42);
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + ((i + 0.5) / n) * w,
      bent = i % 9 === 4 ? 0.3 : 0;
    m.bar([u, y + 0.1, z], [u + bent, y - teeth * (i % 9 === 4 ? 0.7 : 1), z + bent], 0.06, deco({ ...iron, tint: 0xb0aab6 }), 4, 0.02);
  }
}
const lintgate: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const low = after(r) ? 0.5 : 0,
    way = track([[-2.4, 0.02, 4], [2, 0.05, 4], [7, 0.12, 2.6], [12, 0.12, 0.7], [18, 0, 0.3]], 2.6),
    wave = swell(r),
    ground: Ground = pressed((x, z) => {
      const side = smooth(4, 15, Math.abs(z - 2)),
        east = smooth(0, 5, x);
      return Math.max(0.02, east * (0.5 + side * 3.4 + wave(x, z, 9) * 0.5) - low * side * 2);
    }, [way], 3);
  // The yard side: the Thrums' own floor, and roots that came to look and went no further.
  m.quad([-17.4, 0, 17.4], [0.1, 0, 17.4], [0.1, 0, -17.4], [-17.4, 0, -17.4], moss);
  m.box(9, 0, 0, 17, 0.01, 34.8, { ...boards, tint: 0x857a78 }, 'bnsew');
  r.wall('w', damp, { reveal: old });
  // A gatehouse without its roof: its east half stands open to the sky.
  ruin(m, r, 'e', { top: (z) => 19 + 5 * Math.cos(z / 7), hole: { y: 9.5, w: 3.4, h: 6.5, every: 1 }, wool: 0.35 });
  for (const s of ['n', 's'] as const) ruin(m, r, s, { top: (x) => (x < 1.5 ? 28 : mix(25, s === 's' ? 13 : 18, smooth(2, 15, x))), hole: { y: 8.5, w: 3.4, h: 8, skip: (x) => x < 3 }, wool: 0.35 });
  // The mill's outer wall and its arch.
  const T = 1.8;
  m.at(0, 0, 4, Math.PI / 2, () => c.archway(m, 0, 0, 0, 26.8, 27.4, 10, 11.2, T, { ...wall, tint: 0xa9958c }, { ring: { ...old, tex: 'slab', tint: 0xa29a96 }, stones: 13 }));
  m.box(0, 0, -13.4, T, 27.4, 8, { ...wall, tint: 0xa9958c });
  m.at(0, 0, 4, Math.PI / 2, () => {
    portcullis(m, 0, 8.6, -0.1, 9.8, 2.8);
    for (const s of [-1, 1]) m.bar([s * 3.6, 9.4, -0.1], [s * 3.6, 13, 1.4], 0.06, deco(dark), 5);
  });
  // On this side it is still a cellar of the Thrums: piers, a course of slate, and roots that have been as far as the line and thought better of it.
  const inner: Coat = { ...wall, tint: 0x8f8a80 };
  for (const x of [-16.9, -9.2, -2]) m.box(x, 0, 16.9, 1.1, 19.7, 1, inner, 'tb');
  for (const x of [-16.9, -7.6, -2]) m.box(x, 0, -16.9, 1.1, 19.7, 1, inner, 'tb');
  for (const z of [-8.6, 2.6]) m.box(-16.95, 0, z, 0.9, 19.7, 1.1, inner, 'tb');
  for (const [x, y, z, w, d] of [[-9, 8.61, 16.95, 15, 0.5], [-17, 8.6, 0, 0.5, 33], [-3.4, 8.59, -16.95, 7, 0.5]] as const) m.box(x, y, z, w, 0.4, d, { tex: 'slab', tint: 0x8c9084, solid: 'stone' });
  c.roots(m, -16.2, 19.6, -15.6, { n: 5, reach: 4, drop: 15, r: 0.3, yaw: 0.8, fan: 1.3, tint: 0x9a8a62 });
  c.roots(m, -13, 19.6, 15.6, { n: 6, reach: 4.6, drop: 14, r: 0.28, yaw: Math.PI, fan: 1.8, tint: 0x9a8a62 });
  for (const [a, b] of [[[-16.6, 0.1, 15.6], [-1.3, 0.05, 8.6]], [[-16.4, 0.1, -13], [-1.5, 0.05, 0.4]]] as [P, P][])
    tube(m, c.spline([a, [mix(a[0], b[0], 0.35), 0.16, mix(a[2], b[2], 0.2)], [mix(a[0], b[0], 0.7), 0.1, mix(a[2], b[2], 0.75)], b], 9) as P[], 0.16, { tex: 'twist', tint: 0x7d7055, solid: false }, { n: 5 });
  // What comes through the arch is daylight, the first in a while.
  m.lamp(-3.6, 4.6, 4, 0xe9e5f6, 19, 2.6);
  // Wool in, wool out, forty years of chalk: the tally on the wall by the lift, and its lamp.
  for (let i = 0; i < 26; i++) m.box(-16.44, 2 + 0.9 * (i % 3), 4.4 + Math.floor(i / 3) * 0.34 + (i % 3) * 0.05, 0.02, 0.62, 0.05, { tex: 'plain', tint: 0xe4e0cc, solid: false });
  k.light(m, r, -16.6, 5.4, -3.4, { kind: 'wall', yaw: Math.PI / 2, color: 0xa9d08a, reach: 12, power: 1.6 });
  // The line.
  m.box(-0.95, 0, 4, 0.16, 0.03, 10, deco({ tex: 'iron', tint: 0xe8c878 }));
  // Overhead.
  m.box(-8.8, 20.4, 0, 16, 0.6, 34.8, { tex: 'plank', tint: 0x5c564e }, 't');
  c.joists(m, [-16.6, 20.3, -17.2], [-1, 20.3, -17.2], 34.4, { tex: 'plank', tint: 0x544c44 }, { every: 4, h: 0.6 });
  glazing(m, r, { y: 22, rise: 4.4, x: [0.9, 17.5], bones: (x, z) => z < -4 && x < 9, missing: (x, z) => x > 4 || z > -10 });
  for (const [z, h] of [[-12, 22], [-4, 22], [12, 8.6]] as const) column(m, 8, 0, z, h, { foot: true });
  land(m, r, ground, { x: [0.9, 17.4], z: [-17.4, 17.4], step: 1.65, ways: [way] });
  // A tongue of it through the arch, and no further.
  const lip = c.spline([[0.9, 0.06, -1], [-1.7, 0.03, 0.6], [-1.3, 0.04, 2.4], [-2.6, 0.03, 4.4], [-1.5, 0.04, 6.4], [-2, 0.03, 8], [0.9, 0.06, 9]], 14) as P[];
  for (let i = 1; i < lip.length; i++) m.tri([0.9, 0.12, 4], lip[i - 1], lip[i], { ...k.floor, cell: 99, solid: false });
  // Up to the winch, over the arch, and down on the other side by the wool.
  flight(m, [15.4, ground(15.4, -15.6), -15.6], [6.4, 6.2, -15.6], 1.9, { rail: 'r', floor: ground });
  gallery(m, [6.44, 6.2, -15.6], [1, 6.2, -15.6], 2.06, { hold: 'post', floor: ground, rail: 'r' });
  flight(m, [2, 6.2, -14.6], [2, 12.6, -4.4], 1.9, { rail: 'r', floor: ground });
  gallery(m, [2, 12.6, -4.46], [2, 12.6, 14], 2.06, { hold: 'left', rail: 'r' });
  // The tally hut, where wool was weighed and people were counted.
  m.at(12.6, 0, -11.2, 0, () => {
    m.box(0, 0, 0, 5, 3.2, 4, { ...old, tint: 0x8f8588 }, 'b');
    k.cap(m, 0, 3.2, 0, 5.5, 4.5, 0.4);
    k.cornice(m, [-2.7, 3.3, 2.25], [2.7, 3.3, 2.25], { h: 0.7 });
    m.quad([-0.9, 1.2, 2.02], [1.5, 1.2, 2.02], [1.5, 2.5, 2.02], [-0.9, 2.5, 2.02], { tex: 'frostpane', tint: 0xffc890, glow: 1, solid: false, cell: 3 }, [[0, 0], [2, 0], [2, 1], [0, 1]]);
    m.lamp(0.3, 1.9, 3.2, 0xffb868, 9, 1.8);
    r.halo(0.3, 1.9, 2.3, 0xffb060, 1.6, 0.7);
  });
  // Everybody who worked here put a coat on at the line and took it off again. Some are still out.
  k.hooks(m, [-17.2, 2.6, 14.4], [-17.2, 2.6, 7.6]);
  m.box(-15.4, 0, 11, 0.7, 0.45, 6.4, { ...old, tint: 0x9a8876 }, 'b');
  scales(m, 7.4, ground(7.4, -10), -10.4, 0.5);
  skep(m, 15.2, ground(15.2, 5.6), 5.6, 0.3);
  skep(m, -12.6, 0, -4.6, 0.8, false);
  swept(m, 14.4, 0.06, 0.5, 4.4, 3, 0.02, [17, 3.1, 2.7]);
  portal(m, r, 'dr-1');
  portal(m, r, 'dr-road');
  portal(m, r, 'dr-wool', { tint: 0x7a6a5a });
  // Wray's wool, waiting for a day without wind.
  for (const [x, y, z, w, h, d, yaw] of [[-14.8, 0, -7, 2.4, 1.4, 2, 0.1], [-14.6, 1.4, -7.1, 2, 1.2, 1.7, -0.15], [-14.9, 0, -9.6, 2.2, 1.3, 1.9, 0.3], [-11.8, 0, -8, 2, 1.2, 1.7, -0.5], [-15.2, 0, 5, 2.4, 1.4, 2.2, 0.05]] as const) k.bale(m, x, y, z, w, h, d, { yaw });
  k.dune(m, 13, 0.2, 13, 9, 7, 2.6 - low, { yaw: 0.4 });
  k.light(m, r, -9, 20, 8, { drop: 12, color: 0xa9d08a, reach: 17, power: 2.4 });
  k.light(m, r, -9.5, 20, -9, { drop: 13, color: 0xa9d08a, reach: 16, power: 2.2 });
  m.lamp(4, 9, 3, 0xe6e2f4, 22, 1.4);
  // The cold begins at the line, and a breath of wind comes in with it. There is a fire in the lee of the tally hut.
  if (!low) {
    m.zone('cold', 9, 0, 0, 17, 27, 35, { force: 0.35 });
    m.zone('wind', 11.4, 0, 0.3, 12, 4.5, 6, { way: [-4.5, 0, 0] });
  }
  r.mark('brazier', 9, ground(9, -7), -7);
  for (const [x, z] of [[-14, 12], [-10, -11], [13, 8]] as const) r.mark('den', x, x > 0 ? ground(x, z) : 0, z);
  r.mark('haunt', -4, 0, 9);
  r.mark('haunt', 5, ground(5, -3), -3);
};

/* ---------- First Field ---------- */
/** The mixing floor: wool was heaped here from the gallery and walked down by hand. Nobody has stopped heaping. */
const field: Shape = (m, r) => {
  const low = after(r) ? 2 : 0,
    down = (p: P): P => [p[0], Math.max(0.03, p[1] - low * smooth(0.2, 3, p[1])), p[2]],
    wave = swell(r),
    // The way people walk, the way to the shed, and the gully everybody's sledge has been down.
    way = track([[-39, 25.2, 2], [-35, 23, 12], [-25, 17.4, 23], [-12, 11.4, 28], [2, 6.4, 24], [14, 3.2, 13], [24, 1.4, 1], [31, 0.5, -14], [37.6, 0.1, -32], [39.3, 0, -43.4]].map((p) => down(p as P)), 2.4),
    side = track([[24, 1.4, 1], [30, 0.7, 15], [37, 0.2, 25], [43.4, 0, 28.3]].map((p) => down(p as P)), 2.4),
    gully = track([[-39, 25.2, -1], [-31, 21.4, -4], [-20, 14.6, -7], [-8, 8.4, -7], [6, 3.6, -4], [24, 1.4, 1]].map((p) => down(p as P)), 4.4),
    // Heaped against the west wall, highest under the gap in the gallery's rail.
    heap = (x: number, z: number) => 25.4 * (0.5 + 0.5 * Math.exp(-(((z + 0) / 24) ** 2))) * (1 - smooth(-43, 21 + 7 * Math.sin(z / 13), x)),
    hills = (x: number, z: number) =>
      4.6 * hump(x, z, 10, -22, 34, 20, 0.1) + 5.4 * hump(x, z, 24, 36, 34, 17) + 3.8 * hump(x, z, 35, 5, 15, 17) + 4 * hump(x, z, -4, -40, 40, 16) + 2.6 * hump(x, z, 42, -14, 10, 26) + 3 * hump(x, z, -6, 42, 40, 12),
    ground: Ground = pressed((x, z) => {
      const y = Math.max(heap(x, z) + 0.35 * wave(x, z, 11), 0) + hills(x, z) + 0.7 + 0.55 * wave(x, z, 9);
      return Math.max(0.03, y - low);
    }, [gully, way, side], 4);

  r.floor({ ...boards, tint: 0x857a78 });
  // Two metres down there is a floor again, with the rails on it that the carts ran on.
  land(m, r, ground, { step: 2.35, ways: low ? [] : [way, side], bare: low ? 0.09 : 0 });
  if (low) {
    tram(m, [[39.3, 0, -43.8], [38.6, 0, -35], [33, 0, -25], [25, 0, -15.6], [19.4, 0, -14.6]]);
    tram(m, [[43.8, 0, 28.3], [38, 0, 23.4], [30, 0, 19.4], [24.6, 0, 22], [23.6, 0, 29.4]]);
    cart(m, 33.6, 0.16, -26, -2.5, { nose: 0.02, load: 0 });
    cart(m, 27.4, 0.16, 19.8, 1.9, { nose: 0.24, load: 0 });
    sprouts(m, [[20, -13, 9], [27.6, -8, 11], [36.4, -31, 7], [31.4, -36, 10], [22, 13.5, 12], [36.4, 17, 10], [30.6, 24, 8], [41, 10, 7], [12.6, 30, 6], [13, 16, 7], [24, -29, 6], [6, 8, 5]], ground);
  }

  // The mill: walls, windows, trusses, a column every sixteen metres.
  // Its roof went long ago. South and west you look out over what is left of the walls; the piers stand where the girders came down.
  ruin(m, r, 's', { top: (x) => mix(mix(23, 11, smooth(-42, -18, x)), 19, smooth(4, 40, x)) + 1.6 * Math.sin(x / 5), hole: { y: 8.4, w: 3.8, h: 9 }, wool: 0.45 });
  ruin(m, r, 'e', { top: (z) => mix(31, mix(19, 15.5, smooth(-14, 10, z)), smooth(-32, -18, z)) + 1.2 * Math.sin(z / 4), hole: { y: 7.4, w: 3.4, h: 8.5, skip: (z) => z > 12 }, wool: 0.4 });
  ruin(m, r, 'w', { top: (z) => mix(31.4, 17, smooth(12, 42, z)) - (z < -28 ? 1.5 : 0) + 0.8 * Math.sin(z / 3), hole: { y: 26.9, w: 4, h: 3.6, skip: (z) => z > 14 }, wool: 0.35 });
  r.wall('n', wall, { to: 24.6, reveal: old });
  const roof = 29.6,
    standing = (x: number, z: number) => (z < -20 && x < 24) || (z < -4 && x < -28);
  glazing(m, r, { y: roof, rise: 2.2, bones: standing, missing: (x, z) => z > -30 || Math.sin(x * 1.7 + z) > -0.3 });
  // The rest of its columns broke off where they liked, but for the four that carry the duct.
  const bears = (x: number, z: number) => standing(x, z - 2) || standing(x, z + 2),
    duty = (x: number, z: number) => (z === 28 && x > 0) || (z === 12 && x > -20 && x < 10);
  columns(m, r, ground, (x, z) => (bears(x, z) ? roof - 1.2 : duty(x, z) ? 17.9 : ground(x, z) + 7 + 4 * Math.sin(x * 2.1 + z)), { every: 2, r: 0.44, broken: (x, z) => !bears(x, z) && !duty(x, z) });
  // One truss that came down and stayed: its east end is still up.
  girder(m, [18, 23, -4], [2.4, ground(2.4, 3) + 0.9, 3], 1.4, { every: 3 });

  // The drying louvres along the north: some boards left, and the hall beyond.
  along(m, r, 'n', (long) => {
    for (let x = -40; x <= 40; x += 8) m.box(x - 2, 24.62, -0.3, 0.6, 4.96, 0.58, { ...dark }, 'tb');
    m.box(0, 24.6, -0.3, long * 2, 0.5, 0.7, { ...old, tint: 0xa39890 });
    m.box(0, 29.2, -0.3, long * 2, 0.5, 0.7, deco(dark));
    const rnd = chance(m, 1, 2, 3);
    for (let i = 0; i < 11; i++) {
      const x = -42 + i * 8 - 2 + 4;
      if (i === 1 || i === 2 || i === 5) continue;
      for (let j = 0; j < 6; j++) if (rnd() < 0.82) m.at(x, 25.4 + j * 0.64, -0.3, 0, () => beam(m, [-3.6, 0, 0], [3.6, rnd() < 0.15 ? -0.5 : 0, 0], 0.5, 0.05, { ...deco(old), solid: false }));
      m.clip(x, 25, -0.3, 7.4, 4.4, 0.3, 'wood');
    }
  });

  // Galleries: in from the gate along the west wall, round by the north to the thicket's door. Bits of it have gone.
  const G = 26;
  gallery(m, [-42, G, -43], [-42, G, 14], 2.8, { hold: 'right', rail: 'l', open: [[43.6, 48]] });
  gallery(m, [-40.6, G, -41.8], [32, G, -41.8], 2.4, { hold: 'left', rail: 'r', gaps: [[14, 17.4], [37, 41], [57, 60.6]], open: [[0, 2.4]] });
  flight(m, [38.8, 24, -41], [32, G, -41.6], 2.2, { rail: 'r' });
  gallery(m, [38.6, 24, -39.4], [43.4, 24, -39.4], 5.6, { hold: 'left', rail: 'r', open: [[2.2, 5]] });
  // Down from the gallery into the heap: only its top step shows, until the lint has settled.
  flight(m, [-36.6, 22.8, 2.6], [-40.6, G, 2.6], 2.6);
  // And from the bottom of the hall up to that door, for whoever fell.
  flight(m, [42.2, Math.max(0, ground(42.2, -6) - 0.4), -6], [42.2, 12.4, -22], 2, { rail: 'l', floor: ground });
  gallery(m, [42.2, 12.4, -22], [42.2, 12.4, -24], 2, { hold: 'right', rail: 'l' });
  flight(m, [42.2, 12.4, -24], [42.2, 24, -37], 2, { rail: 'l' });

  // What made the hills. The big carding engine, with its workers on its back.
  k.roller(m, 10, 5.3, -21, 10.5, 15, { stand: false });
  for (const [a, R] of [[-0.75, 1.5], [-0.25, 1.9], [0.3, 1.5], [0.85, 1.8]] as const) k.roller(m, 10, 5.3 + Math.cos(a) * (5.25 + R / 2 + 0.05), -21 + Math.sin(a) * (5.25 + R / 2 + 0.05), R, 14.2, { stand: false, wool: R > 1.7 });
  for (const s of [-1, 1]) {
    m.at(10 + s * 8, 0, -21, Math.PI / 2, () => {
      turned(m, 0, 0, 0, [[0, 0.1]], 4, deco(dark), { caps: false });
      c.archway(m, 0, 0, 0, 15, 6.4, 9.6, 5.6, 0.5, { ...iron, tint: 0x6c6876 }, { ring: false, stones: 9 });
    });
  }
  // Its little sister by the way out, and the hopper that fed them both.
  k.roller(m, 25, 3.75, 35.5, 7.4, 12, { stand: false, yaw: 0.06 });
  k.roller(m, 25, 8.3, 34.6, 1.8, 11.4, { stand: false, yaw: 0.06, wool: true });
  hopper(m, -9, 9.5, 14, 7.5, 8.5);
  lineShaft(m, [10, 21, -40], [10, 21, -22], { every: 9, roof: 29, to: [null, null, [10, 12, -21]] });
  // A branch of the wind main, from the shed next door.
  duct(m, [[43.4, 9, 38], [38, 9.4, 37], [35.6, 16, 32], [32, 19, 28], [18, 19, 28], [4, 19, 14], [-7.6, 18.8, 13], [-9, 15.8, 14]], 1);

  // The overseer's cabin, up where he could see everybody.
  m.at(33, 0, 7, -0.3, () => {
    for (const [x, z] of [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.8], [2.2, 1.8]]) m.bar([x, 0.03, z], [x, 6, z], 0.16, dark, 6);
    m.box(0, 5.6, 0, 6.4, 0.3, 5.4, old);
    m.box(0, 5.9, -0.6, 5, 2.8, 3.8, { ...old, tint: 0x94898c }, 'b');
    m.quad([-1.9, 6.7, 1.33], [0.7, 6.7, 1.33], [0.7, 8.1, 1.33], [-1.9, 8.1, 1.33], { tex: 'frostpane', tint: 0xffc890, glow: 1, solid: false, cell: 3 }, [[0, 0], [2, 0], [2, 1], [0, 1]]);
    m.lamp(-0.6, 7.3, 2.6, 0xffb868, 12, 2);
    r.halo(-0.6, 7.4, 1.6, 0xffb060, 1.8, 0.7);
    k.cap(m, 0, 8.7, -0.6, 5.7, 4.6, 0.5);
  });
  // The last cart, where it stuck; a basket that got away; and what somebody still does every morning at both doors.
  cart(m, -9.6, ground(-9.6, 24.4) - 0.25, 24.4, 1.9, { nose: 0.2, load: low ? 0 : 3 });
  skep(m, 20.6, ground(20.6, 9) - 0.2, 9, 0.6);
  skep(m, 28.2, ground(28.2, 4) - 0.1, 4, 0.1, false);
  swept(m, 38.6, Math.max(0.04, ground(38.6, -40)), -41, 4.6, 4, 0, [36.2, 2.6, -43.2]);
  swept(m, 41.4, Math.max(0.04, ground(41.4, 28)), 28.2, 3.6, 3.4, 0, [43.2, 2.6, 31]);
  mitts(m, [35.2, 4.6, 9], [34, 5, 26], 7);
  portal(m, r, 'dr-1');
  portal(m, r, 'dr-2');
  portal(m, r, 'dr-3');
  portal(m, r, 'dr-4');
  rags(m, r, way, ground, { every: 10, from: 5, lit: (i) => i % 4 === 1, blow: -Math.PI / 2 });
  rags(m, r, side, ground, { every: 9, from: 5, lit: (i) => i === 1, blow: -Math.PI / 2 });
  for (const [x, z, yaw] of [[1, -9.5, 0.5], [18.5, -8, -0.4], [16.5, 26, 2.4], [-2, 34, 1.2], [36, -20, 0.1]] as const) r.mark('fleece', x, ground(x, z), z, yaw);
  if (!low) {
    chill(m, r, 0.5);
    m.zone('wind', 4, 0, 0, 76, 30, 80, { way: [-3.4, 0, 0.6] });
  }
  // Fires: at the top, where you'd turn back for it, and under the cabin.
  r.mark('brazier', -34.6, ground(-34.6, 9), 9);
  r.mark('brazier', 31.4, ground(31.4, 9), 9);
  r.mark('lint', 10.5, ground(10.5, -31), -31);
  for (const [x, z] of [[33, 5], [-9, 20], [-24, 27]] as const) r.mark('den', x, ground(x, z), z);
  for (const [x, z] of [[20, 14], [-14, 18], [30, -24], [4, 6], [-20, -20]] as const) r.mark('haunt', x, ground(x, z), z);
};
/** A timber funnel with its mouth at y + h, `w` across. */
function hopper(m: Mason, x: number, y: number, z: number, w: number, h: number) {
  const T = y + h,
    a = w / 2,
    b = w / 5,
    coat: Coat = { ...old, tint: 0x8d8078, double: true, cell: 3 };
  for (let i = 0; i < 4; i++)
    m.at(x, 0, z, (i * Math.PI) / 2, () => {
      m.quad([-b, y, b], [b, y, b], [a, T - 1.6, a], [-a, T - 1.6, a], coat);
      m.box(0, T - 1.6 + i * 0.011, a - 0.1, w + 0.1, 1.55, 0.22, { ...old, tint: 0x9a8d86 });
      m.box(0, T - 0.25 + i * 0.011, a - 0.05, w + 0.3, 0.25, 0.5, { ...old, tint: 0xb0a49e });
      m.bar([a - 0.2, 0.03, a - 0.2], [a - 0.2, T - 1.5, a - 0.2], 0.14, dark, 5);
      beam(m, [-a, y + 1, a], [a, T - 2, a], 0.1, 0.16, deco(dark));
    });
  k.cap(m, x, T - 1.1, z, w - 0.5, w - 0.5, 0.5);
}
/* ---------- Wray's Fold ---------- */
/** The drying cellar under the mixing floor. The Dyeworks' warmth comes up between its boards, which is why anybody would live here. */
const fold: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0xa08c7c });
  r.walls({ ...wall, tint: 0xb79a86, tex: 'brick' }, { reveal: old });
  r.ceiling({ ...old, tint: 0x6e6260 }, { y: 11.2 });
  c.joists(m, [-11.2, 11.2, -11.3], [11.2, 11.2, -11.3], 22.6, { ...old, tint: 0x6a5d58 }, { every: 2.4, h: 0.34 });
  for (const z of [-4, 4]) girder(m, [-11.4, 10.9, z], [11.4, 10.9, z], 0.8);
  columns(m, r, 0, 10.2, { r: 0.3 });
  // The loft you come in by, and down.
  gallery(m, [-11.35, 6, 9.1], [11.35, 6, 9.1], 4.6, { hold: 'post', rail: 'l', lint: false, open: [[20, 23]] });
  flight(m, [10.1, 0, -0.8], [10.1, 6, 6.85], 2.2, { rail: 'r' });
  k.stove(m, r, 5.6, 0, -8.6, { pipe: 10, power: 2.4 });
  k.light(m, r, -4, 10.6, 0, { drop: 4.2, reach: 14, power: 1.8 });
  k.light(m, r, 4, 10.6, 6, { drop: 1.4, reach: 11, power: 1.6 });
  portal(m, r, 'dr-2', { lamp: false });
  portal(m, r, 'dr-12', { lamp: false });
  // Everything she needs is within reach of the stove; everything the Fleeces need is on the floor.
  bench(m, [2.4, 0, -9.6], [0.2, 0, -10.2]);
  boots(m, [8.4, 0, -10.6], [9.6, 0, -10.6], 1);
  k.hooks(m, [11.3, 2.9, -10.6], [11.3, 2.9, -6.6], { each: 1.1, coats: 0.6 });
  k.hackle(m, 9.8, 0, -4.4, 2, 1.5, { yaw: -Math.PI / 2, rows: 1, fluff: 4 });
  mitts(m, [2.2, 3.3, -10.8], [9.6, 3.4, -10.9], 7);
  skep(m, 6.4, 0, -4.8, 0.4);
  skep(m, -10, 0, -4.6, 0.1);
  clock(m, -4, 4.4, -11.36, 0, 0.6);
  k.bale(m, -9.8, 0, 3.4, 2, 1.1, 1.4, { yaw: 1.5 });
  k.bale(m, -9.6, 1.1, 3.6, 1.8, 1, 1.3, { yaw: 1.6 });
  for (const [x, z, yaw] of [[-7, 1.4, 1.1], [-1, -6.4, 2.2]] as const) r.mark('fleece', x, 0, z, yaw);
  r.mark('person', 3.2, 0, -4.6, 0.4);
  r.mark('wray', 3.2, 0, -4.6, 0.4);
  warmth(m, 5.6, 0, -7, 7);
  r.mark('hatch', r.doors['dr-12'].at[0], 0.2, -11);
  r.mark('bed', -8.6, 0, -8.8, 0.9);
  r.mark('page', -9.6, 6.82, 10.9);
  m.box(-9.6, 6, 10.9, 1.6, 0.8, 0.7, { ...old, tint: 0x8d7c70 }, 'b');
  for (const [x, z] of [[-4, 2], [2, 3], [-8, -3]] as const) r.mark('haunt', x, 0, z);
};

export default { lintgate, field, fold };
