/** Selvage: the market town on a stopped shuttle, moored to one still heddle. `areas/selvage/*` builds it, quarter by quarter; this puts the quarters together. */
import { samplerGate, shaftGate } from '../../../areas/selvage/gates';
import { heights, SEAT, TOP } from '../../../areas/selvage/heights';
import { heddle, heddleYaw, hull, wire } from '../../../areas/selvage/hull';
import { square } from '../../../areas/selvage/square';
import { streets } from '../../../areas/selvage/streets';
import type { Shape } from '../../types';
import { hands } from './hands';
import { gangway, hatch, mooring, oven, station } from './ways';

export const town: Shape = (m, r) => {
  const { k, note } = hands(m, r);
  r.daylight();
  r.outlook();
  hull(k);
  heddle(k);
  streets(k);
  square(k);
  heights(k);
  samplerGate(k);
  shaftGate(k, r);
  oven(k, r);
  station(k, r);
  hatch(k, r);
  gangway(k, r);
  mooring(k, r);
  for (const f of k.flues) r.mark('flue', f.x - r.plan.at![0], f.y - r.plan.at![1], f.z - r.plan.at![2]);

  // Oakum's kitchen is warm, and the steam from her kettle goes a long way up.
  m.zone('shelter', 12.2, 0, 0.6, 8, 5, 10.8, { id: 'oakum' });
  m.zone('updraft', 13.2, 8.6, 0.2, 3.4, 11, 4.2, { force: 44 });

  // Where people stand.
  r.mark('oakum', 13.4, 0.05, 0.6, -Math.PI / 2);
  r.mark('threes', 7.83, 0.4, 11.65, -Math.PI / 2);
  r.mark('quillon', -11.4, TOP + 0.05, -19.6, -0.25);
  r.mark('hob', 6.6, 0, -27.3, -0.35);
  r.mark('wray', -6.4, 0, 31.6, 2.2);
  r.mark('pim', 4.6, 0.05, 7.4, 2.6);
  r.mark('madder', 9.6, 0.05, 6.1, -1.1);
  // Where the hero can be put.
  r.mark('spawn.start', -18.2, 0.1, 13.3, Math.PI / 2);
  r.mark('spawn.gate', 2, 0.1, -26, 0);
  r.mark('spawn.oakum', 9.4, 0.15, 0.6, Math.PI / 2);
  r.mark('spawn.loft', -12.6, TOP + 0.1, -11.6, Math.PI);
  r.mark('spawn.eyelet', wire[0], SEAT + 0.1, wire[1], heddleYaw);
  note();
};
