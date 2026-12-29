/** What moves, lives and can be used in the Roll. What stands is in shapes.ts, the people in the cloth in woven.ts, the machines in things.ts. */
import type { Species, V3 } from '../../../game/types';
import { last, person } from '../../../story';
import { blind } from '../../../game/blind';
import { bell } from '../../../sim/goods/hanging';
import { pickup } from '../../../sim/props';
import { shaft } from '../../../look/glow';
import { falling, steam } from '../../../look/weather';
import type { Lives, Room } from '../../types';
import { OUTER, outerWall } from './sheet';
import { morning, station } from './station';
import { dance, firstCloth, lists, press, ratchet } from './things';
import { HOLE } from './core';
import { SOUP, TRACKS } from './heart';
import { ROWS } from './names';
import { file } from './office';
import { DRY, HOUSES, onBelt, onHouse } from './presser';
import { street } from './street';
import { sewnIn } from '../../kits/sewn-in';
import { byDoors, fronts, kinds, late, onWall, paste, woven, type Folk } from './woven';

const lay = (r: Room) => {
  for (const it of r.plan.items ?? []) if (r.has(it.id)) r.item(it.id, r.mark(it.id).at);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);
/** Whatever the plan has living here, by the marks it left. */
const life = (r: Room) => {
  const dens: Partial<Record<Species, V3[]>> = {};
  for (const s of ['rubbing', 'bristletail'] as const) if (r.has(s)) dens[s] = spots(r, s);
  return r.life({ dens });
};
/** Figures along one wall: from (x, y, z) towards `yaw`, `n` of them `each` metres apart, with `go` metres to come and go in. */
const along = (r: Room, x: number, y: number, z: number, yaw: number, n: number, each: number, more: Partial<Folk> = {}): Folk[] => {
  const out: Folk[] = [],
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (let i = 0; i < n; i++) {
    const d = (i - (n - 1) / 2) * each,
      w = onWall(r, x + c * d, y, z - s * d, yaw);
    if (w) out.push({ ...w, kind: (i * 5 + Math.round(x + z + y)) & 7, size: 0.92 + ((i * 37) % 10) * 0.018, ...more });
  }
  return out;
};
const printed = (r: Room, press: boolean) => street(press).map(({ face, n, of, reverse }) => ({
  n, of, reverse: !!reverse, up: [0, 1, 0], at: face.map(([x, y, z]) => r.p(x, y + 0.022, z + (reverse ?? 0) * 0.018)),
  // Both halves of a printed house take the same light under the iron, whichever room was lit first.
  // Halfway between the Press's warm lamps and Before's night light, in linear colour.
  seam: face.map(([x]) => x === r.doors['ro-5'].at[0] ? [0.98, 0.8, 0.97] as const : null),
}));
/** The town in the cloth of the press: on the lengths, through on the under side of them, and on the one that is done. */
function pressed(r: Room) {
  const all: Parameters<typeof paste>[1] = [];
  for (const h of HOUSES) {
    const n = h.puff > 0.5 ? 4 : h.puff ? 2 : 1,
      a = onBelt(h.belt, h.t0, 0),
      b = onBelt(h.belt, h.t0, 0, 1),
      up = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const f: [number, number, number, number] = [i / n, j / n, (i + 1) / n, (j + 1) / n];
        all.push({ n: h.n, up, of: f, at: ([[f[0], f[1]], [f[2], f[1]], [f[2], f[3]], [f[0], f[3]]] as const).map(([u, v]) => r.p(...onHouse(h, u, v, 0.035))) });
      }
    all.push({ n: h.n, up: up.map((q) => -q), at: ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => r.p(...onHouse({ ...h, puff: 0 }, u, v, -0.33))) });
  }
  for (let i = 1; i < DRY.z.length; i++) {
    const [z0, z1, x0, x1] = [DRY.z[i - 1], DRY.z[i], DRY.x + DRY.out[i - 1], DRY.x + DRY.out[i]];
    for (const s of [1, -1]) all.push({ n: [0, 3, 1, 5, 2][i - 1], up: [s, 0, 0], at: [[x1, DRY.y, z1], [x0, DRY.y, z0], [x0, DRY.y + 4, z0], [x1, DRY.y + 4, z1]].map(([x, y, z]) => r.p(x + s * 0.02, y, z)) });
  }
  paste(r, [...all, ...printed(r, true)]);
}
/**
 * The rows round the lists. Empty, until one has read the last of them; then they fill, seat by seat, wherever one isn't looking, and everybody in them stands and looks
 * at who has come. They say nothing.
 */
function audience(r: Room, rows: readonly number[], lists: { at: V3 }[]) {
  const seats: Folk[] = [],
    base = r.p(0, 0, 0);
  rows.forEach((y, n) => {
    for (const [yaw, from, to] of [[N, n ? -15.5 : -7, 19.4], [W, -5.6, 5.6], [E, -6.4, n > 3 ? 3.4 : 0.6]] as const)
      for (let d = from + ((n * 5) % 3) * 0.5; d < to; d += 2.3 + ((n * 7 + Math.round(d * 3)) % 4) * 0.45) {
        const w = yaw === N ? onWall(r, d, y, -7, yaw) : onWall(r, yaw === W ? -14 : 18, y, d, yaw),
          deep = w && (yaw === N ? w.at.z - base.z < -11 : Math.abs(w.at.x - base.x) > 21);
        // Where there is a list, or a ledge in front, nobody.
        if (!w || !deep || lists.some((q) => Math.hypot(q.at.x - w.at.x, q.at.z - w.at.z) < 2.6 && w.at.y < q.at.y + 6.4 && w.at.y > q.at.y - 3)) continue;
        seats.push({ ...w, act: 'stand', kind: (seats.length * 5) % 8, size: 0.88 + ((seats.length * 37) % 10) * 0.012 });
      }
  });
  const them = woven(r, [...seats, ...byDoors(r)]),
    wait = r.flag('#truth') ? [] : them.all.slice(0, seats.length);
  for (const o of wait) them.put(o, seats[o.n].at.clone().setY(base.y - 400), seats[o.n].yaw);
  let t = 0;
  r.every((dt) => {
    if (!wait.length || !r.flag('#truth') || (t -= dt) > 0) return;
    for (let i = 0; i < wait.length; i++) {
      const o = wait[i];
      them.put(o, seats[o.n].at, seats[o.n].yaw);
      if (them.seen(o)) them.put(o, seats[o.n].at.clone().setY(base.y - 400), seats[o.n].yaw);
      else {
        wait.splice(i, 1);
        // One hears that one is no longer alone, and not much more.
        if (wait.length % 7 === 0) r.game.sound.play('step-cloth', seats[o.n].at, { gain: 0.2, pitch: 0.8 });
        t = 0.03;
        return;
      }
    }
  });
}
const N = Math.PI,
  S = 0,
  E = Math.PI / 2,
  W = -Math.PI / 2;

const rooms: Lives = {
  async outer(r) {
    lay(r);
    r.read('ro-slip', r.p(5.4, OUTER.deck + 0.9, -0.6), { title: 'A Pin and a Corner of Paper', text: 'Mr Snell has taken his docket into the Galleries. You can still read the last line on the cloth underneath. He pressed quite hard over the word “sneezed”.' }, 1.6);
    r.read('ro-crowd', r.p(4, 15.4, -10.8), { title: 'A Crowd at a Station', sort: 'WOVEN, ON BOTH SIDES', text: 'They are all looking up the line. Whatever was due is late. They look very like people who were all standing somewhere else a moment ago.' }, 2);
    r.read('ro-backs', r.p(18, 15.4, 10.8), { title: 'The Same Crowd', sort: 'FROM BEHIND', text: 'The backs of the same people. From here you can see how each of them is fastened off, and that nobody has skimped.' }, 2);
    await r.breath();
    station(r);
    // The day comes in where the clock was.
    const { hole, pool, deck } = OUTER,
      from = r.p(hole.x, hole.y, outerWall.n(hole.x, hole.y)),
      way = r.p(pool[0], deck, pool[1]).sub(from);
    if (!blind) r.m.group.add(shaft(from, way, way.length(), hole.R * 1.7, 0xdfe8ff, 0.34, 1.3));
    woven(r, [
      // The crowd on the platform. They come along to wherever you are, and stop.
      ...r.marks('crowd').map((q, i): Folk => ({ ...(onWall(r, q.at.x - r.box.min.x - 32, 14, -9, N) ?? q), act: 'crowd', kind: i & 7, size: 0.9 + (i % 4) * 0.05, go: [-22, 20], off: (i - 4) * 1.35 })),
      ...along(r, 16, 14, 9, S, 6, 2.6, { act: 'back' }),
      ...along(r, -16, 0, -8, N, 5, 4, { act: 'crowd', go: [-9, 9], off: 1.4 }),
      ...along(r, 8, 0, -8, N, 4, 3.4, { act: 'walk', go: [-6, 6] }),
      ...byDoors(r, ['ro-moth']),
    ]);
    late(r);
    await life(r);
  },
  async galleries(r) {
    lay(r);
    r.read('ro-bites', r.p(-14, 1.8, -13), { title: 'Bites', sort: 'ROUND, NEAT', text: 'It has left the wars and eaten the treaties. Of the royal family it has had only the hands.' }, 2.4);
    await r.breath();
    if (!blind) {
      r.m.group.add(falling('dust', r.p(-28, 0, -10), r.p(19, 17, 13), { color: 0xc8dcd0, thick: 0.7, size: 0.8 }).mesh);
      // As it goes, so does the light: back along the holes.
      const from = r.p(19.6, 4.5, 1.2);
      r.m.group.add(shaft(from, r.p(-13, 0.6, 6.2).sub(from), 32, 4.4, 0xe4f8dc, 0.4, 1.15));
    }
    woven(r, [
      // Those the bites have spared.
      ...along(r, -13.2, 16, -12, N, 2, 2.6, { act: 'walk', go: [-1.4, 1.4] }),
      ...along(r, 2.4, 16, -12, N, 2, 2.6, { act: 'walk', go: [-1.4, 1.4] }),
      ...along(r, -18, 0, 11, S, 3, 2.4, { act: 'crowd', go: [-3, 3], off: 1 }),
      ...along(r, 27, 9, 2, E, 3, 3.4, { act: 'walk', go: [-2, 2] }),
      ...byDoors(r),
    ]);
    late(r);
    await life(r);
  },
  async presser(r) {
    lay(r);
    r.marks('nip').forEach((q, i) => press(r, q, i * 0.37, i));
    r.read('ro-press', r.p(5.8, 1.6, 16), { title: 'The Press', sort: 'STILL WARM', text: 'Three rollers, taking turns. A card on the frame says NO ADMITTANCE TO ANYBODY THICKER THAN THIS CARD.' }, 1.4);
    await r.breath();
    pressed(r);
    if (!blind) {
      for (const [x, y, z, high, wide] of [[11, 6, 3, 7, 2], [-11.8, 0.4, 6, 9, 3], [5.8, 0.4, -14, 5, 2]]) r.m.group.add(steam(r.p(x, y, z), { high, wide, color: 0xfff6ee, n: 16, amount: 0.4 }).mesh);
      const from = r.p(-3, 19, 23);
      r.m.group.add(shaft(from, r.p(7, 0, -6).sub(from), 36, 7, 0xfff0dc, 0.22, 1.5));
    }
    await r.breath();
    woven(r, [
      ...along(r, -12, 0, 2, W, 3, 6, { act: 'walk', go: [-4, 4] }),
      ...along(r, 11, 0, -4, E, 3, 2.4, { act: 'crowd', go: [-3, 3], off: 1.5 }),
      // Give the attendant inside the railing room for a shoulder.
      ...along(r, 10, 18, -1, E, 1, 3, { act: 'stand', kind: 3, size: 1.046 }),
      ...byDoors(r),
    ]);
    late(r);
    await life(r);
  },
  async rubbings(r) {
    const won = () => r.item('ro-notion-partner', r.mark('ro-notion-partner').at);
    if (r.get('danced')) won();
    r.read('ro-set', r.marks('place')[0].at.clone().setY(r.p(0, 1, 0).y), { title: 'The Long Dance', sort: 'TWO LINES OF SIX', tone: 'use', text: 'Eleven of them. There is a place chalked in gilt at the bottom of the set, and nobody in it. They won’t go on while they are looked at.' }, 1.6);
    await r.breath();
    dance(r, r.marks('place'), won);
    // Out there is the town, and it is evening in it.
    fronts(r, [[-5, 1], [5.4, 3]].map(([x, n]) => { const w = onWall(r, x, 2, 20, S); return w && { ...w, wide: 4.4, n }; }));
    if (!blind) r.m.group.add(falling('dust', r.p(-9, 0.5, -10), r.p(9, 12, 8), { color: 0xffd89c, thick: 0.5, size: 0.8 }).mesh);
    woven(r, [
      ...along(r, 0, 0.8, -18, N, 5, 2.2, { act: 'dance', kind: 6, size: 0.9 }).map((f, i) => ({ ...f, kind: [6, 5, 3, 7, 1][i] })),
      ...along(r, -17, 0, 6, W, 5, 4, { act: 'crowd', go: [-6, 6], off: 0.8 }),
      ...along(r, 17, 0, 4, E, 5, 4, { act: 'crowd', go: [-6, 6], off: -0.8 }),
      ...byDoors(r),
    ]);
    late(r);
    await life(r);
  },
  async before(r) {
    sewnIn(r, 'ro-page-before', [1.85, 25.29, -23.12], 0, true);
    bed(r);
    // Ring as one draws level with each shop, even on the outside of the kerb.
    const bells = r.marks('shop').map(({ at }, i) => r.add(bell(r.game, at, { drop: 0.12, yaw: W, pitch: 0.28 + i * 0.23, size: 1.35 })));
    let rung = 0;
    r.every(() => {
      if (rung === bells.length || r.game.area.room !== r.id) return;
      const next = bells[rung], p = r.game.player.pos;
      if (Math.abs(p.z - next.pos.z) < 2.3 && p.x > next.pos.x - 9 && p.y > next.pos.y - 3.3) {
        next.ring(0.66, null, null);
        rung++;
      }
    });
    r.read('ro-square', r.p(-7.4, 1.6, 4.6), { title: 'Selvage, Before', sort: 'THE SQUARE, IN THREAD', text: 'The same square. The pump is on the other side, and somebody has thought better of that since.' }, 2.4);
    await person(r, 'threes', r.mark('stall'));
    await r.breath();
    paste(r, printed(r, false));
    // The town, up the steps of the picture: a row of fronts to every street, and the far side of the square.
    fronts(r, [
      ...[-8, -2.6, 2.8, 12].map((z, i) => ({ ...onWall(r, 10, 0, z, E)!, wide: 4.6, n: [0, 3, 1, 2][i] })),
      ...[-8.4, -3.4, 1.6, 9.4].map((z, i) => ({ ...onWall(r, 15.4, 5, z, E)!, wide: 4.4, n: [2, 1, 0, 3][i] })),
      ...[-9, -4, 1, 6].map((z, i) => ({ ...onWall(r, 20.4, 10, z, E)!, wide: 4.4, n: [3, 0, 2, 1][i] })),
      ...[-9.4, -4.4, 0.6, 5.4].map((z, i) => ({ ...onWall(r, 25.4, 15, z, E)!, wide: 4.6, n: [1, 2, 3, 0][i] })),
      ...[-18, -10.4, -3, 3.6].map((z, i) => ({ ...onWall(r, 31, 20.4, z, E)!, wide: 7, n: [0, 5, 1, 3][i] })),
      ...[-31, -9.6, -3, 3.6].map((x, i) => ({ ...onWall(r, x, 0, 10, S)!, wide: 6.6, n: [1, 4, 0, 5][i] })),
      ...[13, 6].map((z, i) => ({ ...onWall(r, -32, 0, z, W)!, wide: 6.4, n: [2, 3][i] })),
    ].filter((f) => f.at));
    await r.breath();
    const you = onWall(r, 6, 0, 14, S);
    if (you) {
      const at = you.at.clone();
      at.y += 1.2;
      r.read('ro-hat', at, { title: 'Somebody', sort: 'IN YOUR HAT', text: 'A small one, at the edge of the crowd, with a hat that is too big. It is your hat. The stitches are four hundred years older than you are.' }, 1);
    }
    woven(r, [
      you && { ...you, kind: kinds.indexOf('you'), size: 0.62, act: 'crowd', go: [-3, 3], off: -2.4 },
      ...along(r, -12, 0, 14, S, 5, 3.2, { act: 'crowd', go: [-6, 8], off: 1 }),
      ...along(r, -20, 0, -20, N, 6, 3.4, { act: 'walk', go: [-6, 6] }),
      ...along(r, 10, 0, -20, N, 5, 3.4, { act: 'walk', go: [-6, 6] }),
      // Keep the same walk along the west wall as the slot widens by 1.2 m on either side.
      ...along(r, -33, 0, -10, W, 3, 2.6, { act: 'crowd', go: [-4, 4], off: 1 }).map((o) => ({ ...o, at: o.at.clone().setZ(o.at.z - 1.2) })),
      ...along(r, 33, 20.4, 0, E, 4, 3, { act: 'walk', go: [-3, 3] }),
      ...along(r, 4, 24, -21, N, 2, 7, {}),
      ...byDoors(r),
    ]);
    late(r);
    await life(r);
  },
  async names(r) {
    lay(r);
    lists(r, [...r.marks('cloth'), r.mark('list')]);
    for (const [i, q] of r.marks('cloth').entries()) r.read('ro-list-' + i, q.at.clone().setY(q.at.y + 2.6), { title: `Selvedge of the ${['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'][i]}`, sort: 'ENDS LEFT OVER', text: i ? 'Sewn down the edge, in a hand nobody else has ever had. Whoever they were, they weren’t in the picture.' : 'Nobody was left over from the first. There wasn’t enough of it.' }, 1.4);
    await last.names(r);
    await r.breath();
    audience(r, ROWS, r.marks('cloth'));
    late(r);
    await life(r);
  },
  async office(r) {
    lay(r);
    bed(r);
    file(r);
    await last.office(r);
    morning(r);
    // The morning, as far as his carpet.
    if (!blind) for (const x of [-3, 2.4]) r.m.group.add(shaft(r.p(x, 8, 9.4), r.p(x - 2, 0, 1.6).sub(r.p(x, 8, 9.4)), 11, 3.4, 0xfff0c8, 0.2, 1.3));
    woven(r, byDoors(r));
    await life(r);
  },
  async core(r) {
    lay(r);
    ratchet(r, r.mark('wheel'));
    firstCloth(r, r.mark('core'), r.mark('loom'));
    await last.core(r);
    if (!blind) r.m.group.add(shaft(r.p(HOLE.x, 27, HOLE.z), r.p(0, -1, 0).sub(r.p(0, 0, 0)), 27, 1.18, 0xffc257, 0.49, 2.1));
    woven(r, byDoors(r));
    late(r);
    await life(r);
  },
  async stairs(r) {
    supper(r);
    r.read('ro-stairs', r.p(0, 9.4, 11), { title: 'The Back Stairs', sort: 'A HUNDRED AND FOUR', text: 'Carpeted, for the quiet. It smells of soup, and the further up the more it smells of it.' }, 1.6);
    if (!blind) {
      r.m.group.add(steam(r.p(...SOUP), { high: 3.4, wide: 0.9, color: 0xfff4e4, n: 12, amount: 0.7 }).mesh);
      r.m.group.add(falling('lint', r.p(-5, 0, -9), r.p(5, 70, 9), { color: 0xffdcb4, n: 160, size: 0.8 }).mesh);
    }
    const folk: Folk[] = [];
    // They go up when you do.
    TRACKS.forEach(([s, y], i) => {
      // From the well, but past the stairs: only on the wall itself, where the seam is.
      const w = onWall(r, s * 9, y, 0, s < 0 ? W : E, 1);
      if (w) folk.push({ ...w, act: 'walk', go: [-6, 6], kind: (i * 5) & 7 });
    });
    woven(r, [...folk, ...byDoors(r)]);
    late(r);
    await life(r);
  },
};
export default rooms;

/** Soup goes down the well on a cord. The bun stays on the landing. */
function supper(r: Room) {
  const { m, game } = r,
    pot = m.part(() => {
      const enamel = { tex: 'plain', tint: 0x73babc, glow: 0.17, solid: false } as const,
        gold = { ...enamel, tint: 0xffdd95, glow: 0.4 };
      m.lathe(0, 0, 0, [[0, 0.46], [0.16, 0.72], [0.72, 0.83], [0.8, 0.9], [0.92, 0.9], [0.92, 0.78]], 14, enamel, false);
      m.lathe(0, 0.85, 0, [[0, 0.8], [0.03, 0.78], [0.03, 0]], 14, { ...gold, tint: 0xff7c24, glow: 0.85 }, false);
      for (const s of [-1, 1]) m.bar([s * 0.84, 0.69, 0], [0, 1.98, 0], 0.046, gold, 6);
      m.bar([0.4, 0.5, 0.16], [0.83, 1.42, 0.53], 0.066, gold, 6);
    }),
    cord = m.part(() => m.bar([0, 0, 0], [0, 1, 0], 0.036, { tex: 'twist', tint: 0xffdf9c, solid: false }, 5)),
    base = r.p(0, 0, 0).y;
  m.place(pot, 1.3, 68, 1.6);
  m.place(cord, 1.3, 69.98, 1.6);
  cord.node.scale.y = 1.12;
  r.add(pickup(game, 'bun', r.p(-6.8, 41, 10.4), 1, r.id));
  const vapour = !blind && steam(r.p(1.3, 68.86, 1.6), { high: 2.6, wide: 0.86, color: 0xfff0d4, n: 10, amount: 0.8 }).mesh;
  if (vapour) m.group.add(vapour);
  let since = -1;
  r.every((dt) => {
    if (game.area.room !== r.id || since >= 6.2) return;
    if (since < 0) {
      const y = game.player.pos.y - base;
      if (y < 34 || y > 44) return;
      game.sound.play('moment.kettle', game.player.pos, { gain: 0.55 });
      since = 0;
    }
    since += dt;
    const t = Math.min(1, since / 6.2), down = 63 * t * t * (3 - 2 * t);
    pot.node.position.y = base + 68 - down;
    cord.node.position.y = pot.node.position.y + 1.98;
    cord.node.scale.y = 1.12 + down;
    pot.node.rotation.y = Math.sin(since * 1.7) * 0.6;
    if (vapour) {
      vapour.position.y = -down;
      vapour.material.uniforms.uAt.value.y = pot.node.position.y + 0.86;
    }
  });
}
