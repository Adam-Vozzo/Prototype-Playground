/** Selvage: the market town on a stopped shuttle, moored to one still heddle. `areas/selvage/*` builds it, quarter by quarter; this puts the quarters together. */
import { laceGate, shaftGate } from '../../../areas/selvage/gates';
import { bridgeY, heights, SEAT, TOP } from '../../../areas/selvage/heights';
import { heddle, heddleYaw, hull, wire } from '../../../areas/selvage/hull';
import { rim } from '../../../areas/selvage/rim';
import { square } from '../../../areas/selvage/square';
import { streets } from '../../../areas/selvage/streets';
import { without } from '../../../areas/unseen';
import { DREAMT } from '../../bake';
import type { P3, Shape } from '../../types';
import { changes, DRAIN, mood } from './changes';
import { hands } from './hands';
import { quay, WHEEL } from './quay';
import { unseen } from './unseen';
import { bellnet, hatch, mooring, oven, station, threshold } from './ways';
import { greatWheel } from './wheel';

export const town: Shape = (m, r) => {
  const { k, note } = hands(m, r),
    wet = mood(k, r);
  r.daylight();
  r.outlook();
  const dreamt = r.flag(DREAMT);
  // In the dream one flies, and there is no telling where one looks from.
  without(m, dreamt ? '' : unseen['selvage.town'], () => {
    hull(k);
    heddle(k);
    streets(k);
    square(k);
    heights(k);
    rim(k);
    laceGate(k);
    shaftGate(k, r);
    oven(k, r);
    station(k, r);
    hatch(k, r);
    quay(k);
    // Awake, the great wheel turns (quay.live.ts). In a dream it stands with the walls, and one flies round it.
    if (dreamt) m.at(WHEEL.x, WHEEL.y, WHEEL.z, 0, () => Object.values(greatWheel(k, true)).forEach((part) => part()));
    mooring(k, r);
    bellnet(k);
    threshold(k);
    changes(k, r, wet);
  });
  for (const f of k.flues) r.mark('flue', f.x - r.plan.at![0], f.y - r.plan.at![1], f.z - r.plan.at![2]);

  // Smoke from forty suppers, with the sun in it: the far end of every street is paler than the near one.
  r.mist(0, 0, 0, 48, 24, 96, 0xf6dccc, 0.0048);

  // Oakum's kitchen is warm, and the steam from her kettle goes a long way up.
  m.zone('shelter', 12.2, 0, 0.6, 8, 5, 10.8, { id: 'oakum' });
  m.zone('updraft', 13.2, 8.6, 0.2, 3.4, 11, 4.2, { force: 44 });

  // Where people stand. While the wash is in, that's upstairs, on whatever was nearest.
  const stand = (who: string, dry: P3, up = dry, yaw = 0, look = yaw) => r.mark(who, ...(wet ? up : dry), wet ? look : yaw);
  // She has taken the soup up to the shelf she sleeps on.
  stand('oakum', [13.4, 0.05, 0.6], [14.3, 2.38, 4.95], -Math.PI / 2);
  stand('threes', [7.83, 0.4, 11.65], [9.5, 3.42, 10.9], -Math.PI / 2);
  stand('quillon', [-11.4, TOP + 0.05, -19.6], undefined, -0.25);
  stand('hob', [6.6, 0, -27.3], [-15.4, TOP + 0.05, -8.4], -0.35, 1.2);
  stand('wray', [-3.4, 0.04, 29.4], [15.4, 6.05, 38.1], 2.2, -2.6);
  stand('pim', [DRAIN[0], 0.08, DRAIN[2]], undefined, 2.6);
  stand('madder', [8.45, 0.05, 6.35], [-8.6, TOP + 0.05, -12.4], -1.1, 0.9);
  // The first evening Quillon is out where the bridge stops, looking at something past the Creel.
  r.mark('quillon.out', -0.9, bridgeY(-0.9) + 0.02, -15.3, 2.9);
  // Where the hero can be put.
  r.mark('spawn.start', -18.2, 0.1, 13.3, Math.PI / 2);
  r.mark('spawn.gate', 2, 0.1, -26, 0);
  r.mark('spawn.oakum', 9.4, 0.15, 0.6, Math.PI / 2);
  r.mark('spawn.loft', -12.6, TOP + 0.1, -11.6, Math.PI);
  r.mark('spawn.eyelet', wire[0], SEAT + 0.1, wire[1], heddleYaw);
  note();
};
