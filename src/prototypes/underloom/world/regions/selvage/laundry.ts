/** A washing skip, run up to the light to dry. The basket has a mouth the width of the two little quays. */
import type { Coat, Mason } from '../../../areas/mason';
import { changed } from '../../../ui/known';
import type { P3, Room } from '../../types';
import { beam, ring, tube, turned, type P } from './kit';
import { cope, floor, hawser, rib, steel } from './landing';

const x = 5.1, z = 14.85, yaw = 0.64, axle = 4.7, fall = 2.4;
const brass: Coat = { ...steel, tint: 0xe6b065, solid: false },
  iron: Coat = { ...steel, tint: 0x45535c, solid: false },
  willow: Coat = { ...hawser, tint: 0xc99052 },
  paint: Coat = { ...rib, tint: 0x439789, solid: false };
const at = (u: number, y: number, v = 0): P3 => [x + u * Math.cos(yaw) + v * Math.sin(yaw), y, z - u * Math.sin(yaw) + v * Math.cos(yaw)];

/** A trimmer under the boarding planks passes the middle joist's load to the hangers on either side.
 * At the foot it is the first joist, so move its hanger to the end of the trimmer. */
export function trimQuay(m: Mason, [near, far]: [P[], P[]]): [P[], P[]] {
  const i = near.findIndex(([u, , v]) => Math.abs((u - x) * Math.sin(yaw) + (v - z) * Math.cos(yaw)) < 1);
  if (i < 0) return [near, far];
  const [, y] = near[i], a = near[i - 1] ?? at(2.5, y, -1.84), b = near[i + 1];
  beam(m, [a[0], y - 0.19, a[2]], [b[0], y - 0.19, b[2]], 0.24, 0.24, iron);
  if (i) near.splice(i, 1);
  else near[0] = a;
  return [near, far];
}

export function davit(m: Mason, high: number) {
  // A lead tray for the drips. Its bearers run out from the edge of the slates to the gangway.
  // Step out after the basket has gone and there is still a way back to the handle.
  for (const v of [13.34, 16.62]) {
    const end = v < 14 ? 8.6 : 11.8;
    m.box((end + 2) / 2, -1.14, v, end - 2, 0.42, 0.32, rib);
    m.box(end - 0.38, -0.74, v, 0.74, 0.56, 0.32, cope);
    m.box(2.13, -0.72, v, 0.26, 0.1, 0.32, cope);
  }
  m.box(4.85, -0.74, 14.94, 5.74, 0.16, 4.04, { ...steel, tint: 0x8a9a9b });
  for (let i = 0; i < 8; i++) m.box(4.85, -0.58, 13.12 + i * 0.52, 5.7, 0.045, 0.08, iron, 'b');
  for (const y of [0, high]) m.at(x, y, z, yaw, () => {
    // The ends of the two extra joists project well past the gangway. Keep the boards above its coping.
    for (const s of [-1, 1]) {
      m.box(3.42, -0.58, s * 1.21, 3.54, 0.38, 0.26, rib);
      m.box(1.88, -0.61, s * 1.21, 0.18, 0.44, 0.3, iron);
      m.box(3.11, -0.22, s * 1.36, 2.82, 0.32, 0.15, cope);
      for (const u of [1.93, 3.84]) m.bar([u, 0.07, s * 1.2], [u, 0.1, s * 1.2], 0.06, brass, 6);
    }
    for (let i = 0; i < 6; i++) m.box(1.97 + i * 0.46, -0.18, 0, 0.455, 0.26, 2.64, i === 0 ? { ...paint, solid: 'wood' } : floor);
    m.box(1.76, -0.25, 0, 0.16, 0.23, 2.7, iron);
    if (!y) return;
    // Twin cheeks outside the opening carry two sheaves on the same straight lead.
    for (const s of [-1, 1]) {
      const v = 1.28 * s;
      m.box(3.02, 0.02, v, 0.29, axle, 0.3, rib);
      m.box(3.02, -0.24, v, 0.36, 0.73, 0.34, iron);
      for (const h of [0.5, 2.75, 4.15]) m.box(3.02, h, v, 0.33, 0.15, 0.32, brass);
      beam(m, [3.02, 2.54, v], [1.4, axle, s * 0.24], 0.18, 0.26, rib);
      beam(m, [3.02, 1.32, v], [4.32, 0, v], 0.14, 0.16, rib);
      m.box(0.48, axle - 0.17, s * 0.24, 5.75, 0.34, 0.2, cope);
      m.bar([3.02, axle + 0.92, v], [-2.18, axle + 0.1, 0.24 * s], 0.055, hawser, 7);
      m.box(3.02, axle - 0.2, v, 0.22, 1.24, 0.22, paint);
    }
    m.box(3.02, axle - 0.22, 0, 0.36, 0.44, 2.98, rib);
    for (const u of [-0.28, 0.28 - fall]) {
      m.bar([u, axle, -0.16], [u, axle, 0.16], 0.31, brass, 16);
      m.bar([u, axle, -0.39], [u, axle, 0.39], 0.09, iron, 8);
    }
    m.bar([-0.28, axle + 0.3, 0], [0.28 - fall, axle + 0.3, 0], 0.062, hawser, 7);
  });
}

function basket(m: Mason) {
  turned(m, 0, 0, 0, [[-0.35, 1.33], [-0.24, 1.56], [0, 1.56]], 24, floor);
  tube(m, ring(0, -0.14, 0, 1.56, { n: 24 }), 0.085, paint);
  const lip = (i: number, y: number, r = 1.53 + y * 0.15): P => [Math.cos(i * Math.PI / 12) * r, y, Math.sin(i * Math.PI / 12) * r];
  // Canvas inside the weave. It keeps both the washing and the passenger in.
  for (let i = 3; i < 21; i++) m.quad(lip(i, 0, 1.44), lip(i + 1, 0, 1.44), lip(i + 1, 0.64, 1.54), lip(i, 0.64, 1.54),
    { tex: 'cloth', tint: 0xe2c99c, solid: 'cloth', double: true });
  // A bent stave at every turn. The willow passes inside one and outside the next.
  for (let i = 3; i <= 21; i++) m.bar(lip(i, -0.26), lip(i, 0.68), 0.055, willow, 6);
  for (let i = 0; i <= 6; i++) {
    const y = i * 0.1 + 0.05;
    tube(m, Array.from({ length: 19 }, (_, j) => lip(j + 3, y, 1.53 + y * 0.15 + ((i + j) % 2 ? 0.052 : -0.052))), i === 6 ? 0.087 : 0.054, i === 6 ? paint : i % 2 ? willow : hawser, { n: 5 });
  }
  for (const i of [3, 9, 15, 21]) {
    const a = lip(i, 0.7);
    tube(m, [lip(i, -0.26), a, [0, 3.24, 0]], 0.043, hawser);
    m.bar(lip(i, 0.5), lip(i, 0.77), 0.112, brass, 8);
  }
  turned(m, 0, 3.12, 0, [[0, 0.19], [0.2, 0.14], [0.34, 0.08]], 10, brass);
  // A towel left out over the far rim, doubled back on itself and hemmed in green.
  const folds = [[-1.33, 0.12], [-1.42, 0.7], [-1.56, 0.8], [-1.75, 0.74], [-1.78, 0.04], [-1.8, -0.02], [-1.81, -0.15]];
  for (let i = 1; i < folds.length; i++) {
    const p = (k: number, s: number): P => [folds[k][0], folds[k][1] + 0.05 * s, 0.48 * s];
    m.quad(p(i - 1, -1), p(i - 1, 1), p(i, 1), p(i, -1), { tex: 'cloth', double: true, solid: false, tint: i === 5 ? paint.tint : 0xfff8e6 });
  }
}

export function washingLift(r: Room, high: number) {
  const { m, game } = r,
    base = r.p(0, 0, 0).y,
    ride = r.ride({
      id: 'washing', at: [x, high, z], yaw, size: [3, 3], stops: [0, -high],
      speed: 15, pull: 13, lever: [-0.88, 0.48], meet: 'now',
      calls: [at(2.32, high + 0.08, 1), at(2.32, 0.08, 1)],
      names: ['Up to the harbour light', 'Down to the washing'],
      build: () => basket(m),
    }),
    weight = m.part(() => {
      turned(m, 0, 0, 0, [[0, 0.23], [0.12, 0.38], [1.46, 0.38], [1.8, 0.08]], 12, iron);
      for (const h of [0.2, 1.24]) turned(m, 0, h, 0, [[0, 0.41], [0.12, 0.41]], 12, brass, { caps: false });
    }),
    cord = (u: number) => m.place(m.part(() => m.bar([0, 0, 0], [0, 1, 0], 0.062, hawser, 7)), ...at(u, 0)).node,
    up = cord(0), down = cord(-fall);
  m.place(weight, ...at(-fall, 0));
  // Old saves have no washing line. A visit to the Mooring Head puts you on the right side of the latch.
  ride.locked = !r.get('washing') && !game.save.seen['harness.moorhead'];
  const tie = m.part(() => {
    for (const y of [0.72, 0.82, 0.92]) tube(m, ring(0.13, y, 0, 0.27, { n: 10 }), 0.065, hawser);
    tube(m, [[0.3, 0.83, 0.2], [0.12, 0.68, 0.34], [0, 0.1, 0.46]], 0.075, hawser);
  });
  m.place(tie, ...at(2.32, 0.08, 1), yaw + Math.atan2(-2.32, -1));
  tie.node.visible = ride.locked;
  r.read('se-washing', at(2.32, 0.9, 1), {
    title: 'Wash Day', sort: 'UP TO THE LIGHT',
    text: 'The latch comes off upstairs. Sheets go up after breakfast. Shirts go up whenever the shirts are ready.',
  }, 1.1);
  r.every(() => {
    if (ride.locked && game.area.room === r.id && game.player.grounded && game.player.pos.y >= base + high - 0.1) {
      ride.locked = false;
      tie.node.visible = false;
      r.set('washing');
      changed(game, { id: 'washing', room: r.id, picture: 'basket', at: r.p(x, 0, z).toArray(),
        focus: r.p(x, high + 1, z).toArray(), line: 'The washing basket now runs up and down the Mooring.' });
      game.sound.play('door.latch', game.player.pos);
      game.persist();
    }
    const y = ride.node.position.y - base;
    weight.node.position.y = base + high - y;
    up.position.y = base + y + 3.28;
    down.position.y = weight.node.position.y + 1.76;
    up.scale.y = high + axle - y - 3.28;
    down.scale.y = axle + y - 1.76;
  });
}
