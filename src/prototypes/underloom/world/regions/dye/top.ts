/** The part of the works that sees the day: the foot of the vent, the drying loft with its broken wall, the book room on its side, and the wall at the back. */
import type { Shape } from '../../types';
import { bookWork, kermesWork, ventfootWork } from './work';
import { loftDress } from './dress';
import { along, b, beam, boards, brick, c, d, deco, dry, eye, flight, portal, rail, shade, shelf, shell, slab, steamMain, tap, tau, WALL, type Coat, type Kit, type Mason, type P } from './cellar';

/** A wall with tall arches in it from `y` up, open to the west; bars in them, which stop people and let the sun by. `at` in the wall's own x. */
function arches(m: Mason, r: Kit, side: 'w' | 'e' | 'n' | 's', from: number, y: number, to: number, holes: { at: number; w: number; h: number }[], coat: Coat) {
  r.wall(side, coat, { to: from, reveal: dry });
  along(m, r, side, (half) => {
    let x = -half - WALL;
    const end = half + WALL,
      cut = holes.map((q, i) => (i < holes.length - 1 ? (q.at + q.w / 2 + holes[i + 1].at - holes[i + 1].w / 2) / 2 : end));
    holes.forEach((q, i) => {
      const W = cut[i] - x;
      // The arch sits off centre in its bay: fill up to it first.
      const side0 = q.at - q.w / 2 - x,
        side1 = cut[i] - (q.at + q.w / 2),
        t = Math.min(side0, side1);
      if (side0 > t + 0.01) m.box(x + (side0 - t) / 2, from, -WALL / 2, side0 - t, to - from, WALL, coat, 'btew');
      if (side1 > t + 0.01) m.box(cut[i] - (side1 - t) / 2, from, -WALL / 2, side1 - t, to - from, WALL, coat, 'btew');
      if (y > from) m.box(q.at, from, -WALL / 2, q.w + 2 * t, y - from, WALL, coat, 'bew', { ...slab, cell: 3 });
      c.archway(m, q.at, y, -WALL / 2, q.w + 2 * t, to - y, q.w, q.h, WALL, coat);
      for (let u = -q.w / 2 + 0.9; u < q.w / 2 - 0.3; u += 1.3) m.bar([q.at + u, y, -0.3], [q.at + u, y + q.h - 0.3, -0.3], 0.05, deco({ tex: 'iron', tint: 0x5a5350 }), 4);
      m.clip(q.at, y, -0.3, q.w, q.h, 0.14, 'grate');
      x += W;
    });
  });
}

/* ---------- Vent Foot ---------- */
const ventfoot: Shape = (m, r) => {
  const wall: Coat = { ...d.wall, tint: 0xa88f84, cell: 3 },
    R = 5.2,
    top = 27.4;
  r.outlook();
  r.daylight();
  shell(m, r, { open: 'w', wall });
  arches(m, r, 'w', 15.4, 16.6, 28, [{ at: -9, w: 6, h: 8 }, { at: 0, w: 6, h: 8 }, { at: 9, w: 6, h: 8 }], wall);
  // The flue closes over you like a bottle, and in its neck is the white hole.
  const n = 20,
    out = (a: number, y: number): P => {
      const s = 15.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return [Math.sin(a) * s, y, Math.cos(a) * s];
    },
    neck = (a: number, y: number): P => [Math.sin(a) * R, y, Math.cos(a) * R];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau + tau / 8,
      e = ((i + 1) / n) * tau + tau / 8;
    m.quad(out(a, 25.6), neck(a, 26.6), neck(e, 26.6), out(e, 25.6), { ...brick, tint: 0x8a6c62, foot: 0 });
    m.quad(neck(a, 26.6), neck(a, top), neck(e, top), neck(e, 26.6), { ...brick, tint: 0xb09a92, foot: 0 });
  }
  m.poly(Array.from({ length: n }, (_, i) => neck(-(i / n) * tau, top)), { tint: 0xf2eef6, glow: 1, solid: false, cell: 99 });
  m.lamp(0, 24, 0, 0xe8e6f6, 26, 1.7);
  m.lamp(0, 14, 0, 0xe8e6f6, 20, 0.7);
  // Under it the grate the warm comes up through, and the ring the lint leaves, which never lands inside it.
  d.floorGrate(m, r, 0, 0, 0, 8, 8, { power: 1.9 });
  c.turned(m, 0, 0, 0, [[0.015, 11.4], [0.28, 9.6], [0.32, 8.6], [0.03, 6.9]], 24, { tex: 'lint', tint: 0xe9d2d2, solid: 'cloth', cell: 2 }, { caps: false });
  m.zone('updraft', 0, 0.3, 0, 7.5, 23, 7.5, { force: 40 });
  // Round the wall and up: three flights, and the arches on the way.
  flight(m, [11, 0, -13.8], [-2.6, 7, -13.8], 3.1, { foot: 0, rail: 'l' });
  shelf(m, [-2.6, 7, -13.8], [-15.4, 7, -13.8], 3.1, { hold: 'r', rail: '' });
  flight(m, [-13.8, 7, -12.2], [-13.8, 15, 3], 3.1, { rail: 'l' });
  shelf(m, [-13.8, 15, 3], [-13.8, 15, 12.2], 3.1, { hold: 'r', rail: 'l' });
  shelf(m, [-15.4, 15, 13.8], [-7, 15, 13.8], 3.1, { hold: 'r', rail: '' });
  flight(m, [-7, 15, 13.8], [6.6, 22, 13.8], 3.1, { rail: 'l' });
  shelf(m, [6.6, 22, 13.8], [15.4, 22, 13.8], 3.1, { hold: 'r', rail: 'l' });
  portal(m, r, 'dy-vent');
  portal(m, r, 'dy-1');
  portal(m, r, 'dy-2');
  tap(m, r, 15.3, 0, -7, -Math.PI / 2);
  r.mark('bed', 11.6, 0.02, 6, -Math.PI / 2);
  r.mark('yellow', -13.4, 0.02, 3.6);
  r.mark('red', -8.4, 0.02, 10.4);
  r.mark('blue', 11, 0.02, -8.4);
  r.mark('embers', -8.2, 5.2, 11.2);
  r.mark('wire', 11.4, 2.1, -8.8);
  for (const [x, z] of [[12, 11], [-11.6, 8], [-4, -9]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[6.4, 5], [-6.8, 4], [-5, -6.6], [7, -5]] as const) r.mark('haunt', x, 0, z);
  ventfootWork(m, r);
};

/* ---------- The Drying Loft ---------- */
const dryingloft: Shape = (m, r) => {
  r.outlook();
  r.daylight();
  const wall: Coat = { ...brick, tint: 0xa58c80, foot: 0.3 };
  shell(m, r, { open: 'w', wall, floor: { ...dry, tint: 0x9c8c84 } });
  // The west wall came down one night and took its windows with it. The piers are still there, and two ends, and what you can lean on.
  const T = r.h,
    tops: [number, number, number][] = [[-26, -17.4, T], [-17.4, -14.4, 10.1], [-14.4, -11, 6.1], [-11, -4, 2.1], [-4, 1.4, 1.2], [1.4, 5, 2.6], [5, 8.6, 5.2], [8.6, 19, 8.4], [19, 21.6, 15], [21.6, 26, T]],
    door = [r.doors['dy-15'], r.doors['dy-2']];
  for (const [a, e, h] of tops) {
    const holes = door.filter((q) => q.at[2] > a && q.at[2] < e);
    let z = a;
    for (const q of holes) {
      m.box(-17.7, 0, (z + q.at[2] - q.wide / 2) / 2, 0.6, h, q.at[2] - q.wide / 2 - z, wall, 'b', slab);
      m.box(-17.7, q.high, q.at[2], 0.6, h - q.high, q.wide, wall, '', slab);
      m.quad([-18, 0.012, q.at[2] + q.wide / 2], [-17.4, 0.012, q.at[2] + q.wide / 2], [-17.4, 0.012, q.at[2] - q.wide / 2], [-18, 0.012, q.at[2] - q.wide / 2], slab);
      z = q.at[2] + q.wide / 2;
    }
    m.box(-17.7, 0, (z + e) / 2, 0.6, h, e - z, wall, 'b', slab);
  }
  // What is left of it goes up like a stair for somebody with one more jump in them than you have.
  m.box(-16.71, 0, -15.93, 1.4, 10.07, 2.9, wall, 'b', slab);
  m.box(-16.71, 0, -12.75, 1.4, 6.07, 3.36, wall, 'b', slab);
  for (const z of [-6, 10]) m.box(-16.6, 0, z, 1.6, 34.4, 2.4, { ...brick, tint: 0xa58c80 }, 'b');
  for (const [z, y] of [[-15, 0.4], [-9, 0.3], [2, 0.3]] as const) c.rubble(m, -14.6, 0, z, 2.2 + y, { ...brick, cell: 99 }, { n: 7, big: 0.9 });
  // Its roof is the mill's floor, and the drums stand on it.
  r.ceiling({ ...boards, tint: 0x6e625e }, { y: 35 });
  for (const z of [-22, -14, -6, 2, 10, 18]) beam(m, [-17.4, 34.3, z], [17.4, 34.3, z], 0.6, 1.4, { ...d.iron, cell: 4 }, 'ns');
  for (const z of [-17, 1, 19]) d.poles(m, 0, 30.5, z, 26, 8, { every: 4, up: 3.2 });
  // What hangs there. Dry ones are as hard as doors.
  const cloths: [x: number, z: number, w: number, long: number, dye: 'red' | 'blue' | 'yellow', stiff?: boolean][] = [
    [-9, -21, 3.4, 23, 'red'], [-3, -21, 3, 26, 'yellow', true], [4, -17, 3.6, 20, 'blue'], [10, -13, 3.2, 24, 'red', true], [-10, -13, 3, 18, 'blue'],
    [-6, -3, 3.4, 27, 'yellow'], [1, 1, 3, 22, 'red'], [8, -3, 3.4, 25, 'blue', true], [-11, 5, 3, 15, 'red'], [6, 5, 3.6, 19, 'yellow'],
    [-7, 15, 3, 21, 'blue', true], [0, 19, 3.6, 24, 'red'], [-10, 23, 3.2, 17, 'yellow'], [7, 15, 3, 16, 'blue'],
  ];
  for (const [x, z, w, long, dye, stiff] of cloths) d.bolt(m, x, 30.5, z, w, long, { dye, stiff, pole: false, back: long * 0.7, wet: !stiff });
  // From the warm door down: timber on brackets, and back again.
  const wood = { coat: { ...boards, tint: 0x8c7c6e }, top: boards, thick: 0.34 };
  shelf(m, [15.7, 24, 5], [15.7, 24, 13], 3.4, { ...wood, hold: 'l', rail: 'r' });
  flight(m, [15.7, 17, 22.2], [15.7, 24, 13], 3.2, { ...wood, rail: 'l' });
  shelf(m, [17.4, 17, 23.8], [12.6, 17, 23.8], 3.2, { ...wood, hold: 'l' });
  flight(m, [1.4, 10, 23.8], [12.6, 17, 23.8], 3.1, { ...wood, rail: 'l' });
  shelf(m, [1.4, 10, 23.8], [-2, 10, 23.8], 3.1, { ...wood, hold: 'l' });
  shelf(m, [-0.3, 10, 22.3], [-0.3, 10, 19], 3.4, { ...wood });
  for (const x of [-1.6, 1]) m.box(x, 0, 19.4, 0.4, 9.66, 0.4, { ...d.bears.wood, cell: 4 }, 'bt');
  flight(m, [12.6, 3, 20.5], [1.4, 10, 20.5], 3, { ...wood, rail: 'r' });
  shelf(m, [12.6, 3, 20.5], [15.8, 3, 20.5], 3, { ...wood, foot: 0 });
  flight(m, [14.2, 0, 14.4], [14.2, 3, 19], 3, { foot: 0 });
  // The mordant bath, smoking, and behind it the porch of the book room.
  const [bx0, bx1, bz0, bz1] = [-14.4, -5, 5.4, 18.6];
  for (const [x, z, w, e] of [[(bx0 + bx1) / 2 + 0.3, bz0 - 0.3, bx1 - bx0 + 0.6, 0.6], [(bx0 + bx1) / 2 + 0.3, bz1 + 0.3, bx1 - bx0 + 0.6, 0.6], [bx1 + 0.3, (bz0 + bz1) / 2, 0.6, bz1 - bz0], [bx0 - 0.3, (bz0 + bz1) / 2, 0.6, bz1 - bz0]] as const) m.box(x, 0, z, w, 0.8, e, dry, 'b', slab);
  r.water((bx0 + bx1) / 2, 0.62, (bz0 + bz1) / 2, bx1 - bx0, bz1 - bz0, 0.6, 0x9c8a6a, { murk: 0.95, foam: true, shallow: true, mirror: 0xffcf9a });
  m.zone('hurt', (bx0 + bx1) / 2, 0, (bz0 + bz1) / 2, bx1 - bx0, 0.7, bz1 - bz0, { id: 'bath' });
  for (const z of [bz0 - 0.3, bz1 + 0.3]) m.box(-16, 0, z, 2.8, 5.4, 0.6, wall, 'b');
  m.box(-16, 5.4, 12, 3, 0.5, 14.4, { ...d.wood, tint: 0x7c6c60 });
  r.mark('ring', -9.6, 6.6, 12);
  m.lamp(-9.6, 3, 12, 0xffd9a4, 11, 1);
  steamMain(m, r);
  for (const id of ['dy-2', 'dy-8', 'dr-warm']) portal(m, r, id);
  portal(m, r, 'dy-15', { lamp: 8 });
  tap(m, r, 17.3, 0, -8, -Math.PI / 2);
  // His bench, by the warm pipe's foot, looking out.
  m.box(3.2, 0, -22.6, 2.4, 0.5, 0.8, { ...boards, cell: 99 }, 'b');
  r.mark('snell', 3.2, 0.5, -22.6, 0.3);
  // And a roof over it, though there is one. It is for when the reed comes down; so is the place under the stair.
  const lean = { ...boards, tint: 0x82725f };
  m.quad([-0.6, 2.75, -20.9], [7, 2.75, -20.9], [7, 3.5, -25.4], [-0.6, 3.5, -25.4], { ...lean, solid: 'wood', cell: 3 });
  m.quad([-0.6, 3.38, -25.4], [7, 3.38, -25.4], [7, 2.63, -20.9], [-0.6, 2.63, -20.9], { ...lean, tint: 0x5e5248, solid: false, cell: 3 });
  m.box(3.2, 2.58, -20.9, 7.7, 0.2, 0.12, { ...d.bears.wood, cell: 4 });
  for (const x of [-0.4, 6.8]) m.box(x, 0, -21.05, 0.2, 2.6, 0.2, { ...d.bears.wood, cell: 4 }, 'b');
  m.zone('shelter', 3.2, 0, -23.2, 7.6, 2.9, 4.8);
  m.zone('shelter', 3.4, 0, 21.6, 7.6, 3.4, 5);
  m.box(-13.4, 13.6, -19.6, 5, 0.4, 5, boards);
  for (const x of [-15.4, -11.6]) beam(m, [x, 13.6, -17.4], [x, 9.6, -21.6], 0.3, 0.3, { ...d.bears.wood, cell: 4 });
  r.mark('lint', -13.6, 14.05, -20);
  // Under three wet ones, three pools; and over one of them something that spits, and over another a wire.
  r.mark('red', 1, 0.02, 1);
  r.mark('yellow', 7.4, 0.02, 7);
  r.mark('blue', 4.4, 0.02, -15.6);
  r.mark('embers', 2, 6, 1.6);
  r.mark('wire', 4.9, 2.1, -16.4);
  for (const [x, z] of [[8, 9], [-11, -8], [10, -19]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[2, -8], [-6, -16], [6, 0]] as const) r.mark('haunt', x, 0, z);
  loftDress(m, r);
  m.lamp(-6, 20, -4, 0xffe6c0, 32, 0.9);
  d.light(m, r, 6, 7, -18, { drop: 2, reach: 14 });
};

/* ---------- The Sample Book ---------- */
const samplebook: Shape = (m, r) => {
  r.outlook();
  r.daylight();
  const wall: Coat = { tex: 'plaster', tint: 0xb9ad9e, solid: 'stone', foot: 0.3 };
  shell(m, r, { open: 'w', wall, floor: { ...boards, tint: 0xa8937c } });
  r.ceiling({ ...boards, tint: 0x7a6a5c }, { y: 15 });
  for (const z of [-8, -4, 0, 4, 8]) beam(m, [-9.4, 14.6, z], [9.4, 14.6, z], 0.5, 0.8, { ...d.bears.wood, cell: 4 }, 'ns');
  // One window. It is a swatch too.
  along(m, r, 'w', (half) => {
    const [w, y, h] = [3.4, 3.2, 4.4];
    m.box(0, 0, -0.3, 2 * half, y, 0.6, wall, 'b', slab);
    m.box(0, y + h, -0.3, 2 * half, r.h - y - h, 0.6, wall);
    for (const s of [-1, 1]) m.box(s * (half / 2 + w / 4), y, -0.3, half - w / 2, h, 0.6, wall, 'bt');
    m.clip(0, y, -0.3, w, h, 0.1, 'glass');
    for (const x of [-w / 6, w / 6]) m.box(x, y, -0.3, 0.1, h, 0.1, deco(d.bears.wood));
    m.box(0, y + h * 0.55, -0.3, w, 0.1, 0.1, deco(d.bears.wood));
  });
  shelf(m, [9.4, 2, 0.3], [6.6, 2, 0.3], 4.4, { foot: 0, coat: { ...boards, tint: 0x8c7a68 }, top: boards });
  flight(m, [2.8, 0, 0.3], [6.6, 2, 0.3], 3, { foot: 0, top: boards });
  // Every colour ever made, pinned up to where the ladder goes.
  for (const [side, from, to] of [['n', -9, 9], ['s', -9, 9]] as const) along(m, r, side, () => {
    for (let x = from + 1.5; x < to; x += 3) for (let y = 1; y < 11; y += 3) m.quad([x - 1.35, y, 0.06], [x + 1.35, y, 0.06], [x + 1.35, y + 2.7, 0.06], [x - 1.35, y + 2.7, 0.06], { tex: 'swatches', tint: 0xffffff, solid: false, cell: 3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  });
  m.box(-2, 0, -4.6, 5, 1, 1.6, { ...boards, cell: 99 }, 'b');
  r.mark('spool', -3, 1.05, -4.6);
  r.mark('page', -0.6, 1.05, -4.6);
  r.mark('pin', -9.1, 2.4, 3.4, Math.PI / 2);
  portal(m, r, 'dy-15');
  d.light(m, r, 2, 8, 3, { drop: 2.4, reach: 15, power: 2 });
  m.lamp(-6, 6, 0, 0xffe2ba, 14, 1.2);
  bookWork(m, r);
};

/* ---------- The Kermes Wall ---------- */
const kermeswall: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const wall: Coat = { ...d.wall, tint: 0xac978a, cell: 3 },
    T = 43.4;
  shell(m, r, { open: 'w', wall });
  arches(m, r, 'w', 28.4, 29.4, 44, [{ at: 7.4, w: 9, h: 11.6 }], wall);
  r.ceiling({ ...boards, tint: 0x6e625e }, { y: T });
  for (const z of [-12, -4, 4, 12]) beam(m, [-15.4, T - 0.6, z], [15.4, T - 0.6, z], 0.7, 1.3, { ...d.iron, cell: 4 }, 'ns');
  // The wall that holds the hill back: three buttresses, and courses that stand out where it has bulged.
  for (const z of [-12, 4]) m.box(14.6, 0, z, 1.8, T - 1.2, 2.4, brick, 'be');
  const step = (x: number, y: number, z: number, w: number, e: number) => {
    m.box(x, y - 0.8, z, w, 0.8, e, brick, '', { ...slab, cell: 2.5 });
    if (y > 3) b.corbel(m, 15.4, y - 0.8, z, 1.4, e * 0.7, { ...brick, cell: 99 }, { yaw: -Math.PI / 2 });
    else m.box(x + 0.4, 0, z, w - 0.8, y - 0.8, e - 0.8, brick, 'bt');
  };
  const ways: [number, number, number, number, number][] = [
    [11.4, 1.7, 9.8, 5, 4], [12.4, 3.5, 5, 4, 3.6], [12.8, 5.3, 0.4, 4, 3.6], [12.4, 7.1, -4.4, 4.4, 4], [11.2, 8.9, -10.4, 7, 4.6],
    [12.8, 10.7, -5, 3.6, 3.6], [12.6, 12.5, 0, 4, 3.4], [12.8, 14.3, 5, 3.6, 3.6], [10.8, 16.1, 10.6, 8, 4.6],
    [12.6, 17.9, 5.2, 3.8, 3.4], [12.8, 19.7, 0.4, 3.8, 3.4], [12, 21.5, -4.6, 5, 4],
  ];
  for (const q of ways) step(...q);
  // Over to the loft's back door, on a truss the whole width of the well.
  shelf(m, [12.4, 23.4, 0], [12.4, 23.4, 9], 4, { coat: { ...boards, tint: 0x8c7c6e }, top: boards, thick: 0.4 });
  flight(m, [10.4, 23.4, 7.3], [9.2, 24, 7.3], 3, { coat: boards, top: boards, thick: 0.4 });
  const over = { coat: { ...boards, tint: 0x8c7c6e }, top: boards, thick: 0.4 };
  shelf(m, [9.2, 24, 7.3], [-7.4, 24, 7.3], 3, { ...over, rail: 'lr' });
  // The rail gave out there one morning, and they put the sweepings under it and called it a stair.
  shelf(m, [-7.4, 24, 7.3], [-15.4, 24, 7.3], 3, { ...over, rail: 'r' });
  c.turned(m, -11, 0, 10.6, [[0, 2.7], [0.5, 2.3], [1, 1.4], [1.25, 0.3]], 12, { tex: 'lint', tint: 0xd8b0a8, solid: 'cloth', cell: 2 });
  for (const z of [6, 8.6]) b.truss(m, -3, 23.4, z, 24, 2.4, { yaw: 0 });
  steamMain(m, r);
  portal(m, r, 'dy-7');
  portal(m, r, 'dy-8');
  tap(m, r, -15.3, 0, -8, Math.PI / 2);
  r.mark('patch', 11, 31.65, -11);
  m.box(12.8, 26.8, -5, 3.8, 0.8, 3.6, brick, '', slab);
  b.corbel(m, 15.4, 26.8, -5, 1.4, 2.5, { ...brick, cell: 99 }, { yaw: -Math.PI / 2 });
  m.box(11.4, 30.8, -11, 7, 0.8, 4.6, brick, '', slab);
  b.corbel(m, 15.4, 30.8, -11, 3, 3, { ...brick, cell: 99 }, { yaw: -Math.PI / 2 });
  r.mark('ring', 8, 30, -3);
  for (const [x, y, z] of ways) r.mark('kermes', x, y, z);
  for (const [x, z] of [[-4, -8], [2, 8], [-9, 2]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[4, -2], [-6, 6], [8, 9]] as const) r.mark('haunt', x, 0, z);
  eye(m, r, [-13.5, -5, -11.5, -0.5], { y: T, down: 40, n: 4 });
  d.light(m, r, -10, 5.4, -2, { drop: 1.4, reach: 13 });
  kermesWork(m, r);
};
void rail;
void shade;

export default { ventfoot, dryingloft, samplebook, kermeswall };
