/** What moves, lives and can be used in the Creel, by room. See "How to build a room" in docs/underloom/engine.md. */
import type { Lives, Room } from '../../types';
import { made } from '../../../fauna/fauna';
import { person } from '../../../story';
import { thing } from '../../../game/registry';
import * as T from 'three';
import { threads } from '../../kits/creel';
import { cage, conveyor, furnish, marks, roller, ropeLadder, spots, stairOnThread, threadOf } from './machines';
import { BELTS, BELT_WIDE, CAGE, ROADS, THREADS, WEB } from './sites';

const bedAt = (r: Room) => {
  const q = r.mark('bed');
  r.bed(q.at, { yaw: q.yaw });
};

const lives: Lives = {
  async beltfoot(r) {
    furnish(r);
    for (const q of BELTS) conveyor(r, q, BELT_WIDE, 2.2, 0xe6ddca);
    await r.life({ dens: { quill: spots(r, 'den') } });
  },
  async lowracks(r) {
    furnish(r);
    ROADS.forEach((q, i) => roller(r, q, threads[i === 1 ? 2 : 0]));
    ropeLadder(r, r.mark('ladder'), 0, 'ladder');
    await r.breath();
    await person(r, 'threes', r.mark('stall'));
    await r.life({ dens: { quill: spots(r, 'den'), nib: spots(r, 'den') }, haunts: spots(r, 'haunt') });
  },
  async counting(r) {
    furnish(r);
    bedAt(r);
    await person(r, 'quillon', r.mark('quillon'));
  },
  async turning(r) {
    furnish(r);
    stairOnThread(r);
    await r.life({ dens: { quill: spots(r, 'den') }, perches: spots(r, 'perch') });
  },
  async spindles(r) {
    furnish(r);
    // Until she is here to spin them herself, the lines are ordinary ones.
    if (!made('spinner')) for (const [a, b] of WEB) threadOf(r, a, b, 0xf2ead8, 0.045);
    await r.life({ dens: { spinner: spots(r, 'spinner'), nib: spots(r, 'den') }, perches: spots(r, 'web'), haunts: spots(r, 'larder') });
  },
  async crabshelf(r) {
    furnish(r);
    if (r.has('best')) r.item('head-gaff', r.mark('best').at);
    await r.life({ haunts: spots(r, 'queue') });
  },
  async highracks(r) {
    furnish(r);
    bedAt(r);
    await person(r, 'pim', r.mark('pim'));
    await r.life({ dens: { quill: spots(r, 'den') }, perches: spots(r, 'perch') });
  },
  async windgap(r) {
    furnish(r);
    await r.life({ perches: spots(r, 'perch') });
  },
  async washing(r) {
    furnish(r);
    await r.life({ dens: { shears: spots(r, 'sleeper') }, perches: marks(r, 'line-mid').filter((_, i) => i % 5 === 2).map((q) => q.at) });
  },
  threadbridge(r) {
    furnish(r);
    for (let i = 0; i < THREADS.n; i++)
      for (const q of [THREADS.one, THREADS.two]) {
        const z = (i - (THREADS.n - 1) / 2) * THREADS.apart;
        threadOf(r, [q.a[0], q.a[1], z], [q.b[0], q.b[1], z], threads[i === 4 ? 0 : 2]);
      }
  },
  dowager(r) {
    furnish(r);
    bedAt(r);
  },
  async run(r) {
    furnish(r);
    await person(r, 'snell', r.mark('snell'));
    if (r.flag('#caught')) return;
    const at = r.mark('catch').at,
      e = r.add({
        ...thing('dropped-stitch', new T.Object3D(), ['interact'], at.clone()),
        radius: 0.6,
        height: 2,
        interact: {
          label: 'Catch it',
          radius: 2.2,
          use: () => {
            if (!r.is('catch')) return;
            r.done('#caught');
            e.gone = true;
          },
        },
        update() {},
      });
  },
  hoist(r) {
    furnish(r);
    const { x, z, size, stops } = CAGE,
      side = z + size / 2 + 1;
    r.ride({
      id: 'cage',
      at: [x, stops[0], z],
      size: [size, size],
      stops: stops.map((y) => y - stops[0]),
      speed: 6,
      calls: [[x - size / 2 - 0.9, stops[0], z + 1.4], [x - 2.2, stops[1], side], [x - 2.2, stops[2], side]],
      names: ['Down to the Run', 'Selvage, 1 Floor', 'Up to the head'],
      build: () => cage(r, size),
    });
  },
  reacher(r) {
    furnish(r);
  },
  async flue(r) {
    furnish(r);
    await r.life({ perches: spots(r, 'perch') });
  },
};
export default lives;
