import * as T from 'three';
import type { Area, AreaBuilder } from '../game/types';
import { passing } from '../look/horizon';
import { palettes } from './palettes';
import { samplerGate, shaftGate } from './selvage/gates';
import { heights, SEAT, TOP } from './selvage/heights';
import { below, depths, heddle, heddleYaw, hull, wire } from './selvage/hull';
import { Kit } from './selvage/kit';
import { life } from './selvage/life';
import { paintSelvage } from './selvage/paint';
import { square } from './selvage/square';
import { streets } from './selvage/streets';

const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/** The hub: a market town on a stopped shuttle, moored to one still heddle. `selvage/*` builds it, quarter by quarter. */
export const build: AreaBuilder = async (game, m, pause = async () => {}) => {
  paintSelvage();
  const k = new Kit(game, m);
  hull(k);
  await pause();
  heddle(k, palettes.selvage.far);
  await pause();
  streets(k);
  await pause();
  square(k);
  await pause();
  heights(k);
  await pause();
  const gate = samplerGate(k),
    breath = shaftGate(k);
  // Dry and warm at Oakum's; and over her kettle, a column of steam that will carry a bell.
  m.zone('shelter', 12.2, 0, 0.6, 8, 5, 10.8, { id: 'oakum' });
  m.zone('updraft', 13.2, 8.6, 0.2, 3.4, 11, 4.2, { force: 44 });
  below(k);
  const deep = depths(k, palettes.selvage.far);
  await pause();
  const step = await life(k, gate, breath);
  // One of the others, still running. It comes by behind the heddle and does not slow down.
  const late = passing(at(-330, 46, -210), at(300, 8, -250), 150, palettes.selvage.far, 95);
  m.group.add(late.mesh);
  k.halos.show(m.group);
  const [ex, ez] = wire(0);
  const area: Area = {
    id: 'selvage',
    title: 'Selvage',
    subtitle: 'The edge that does not fray',
    palette: palettes.selvage,
    spawns: {
      start: { pos: at(4, 0.1, 26.2), yaw: Math.PI },
      gate: { pos: at(2, 0.1, -26), yaw: 0 },
      oakum: { pos: at(9.4, 0.15, 0.6), yaw: Math.PI / 2 },
      loft: { pos: at(-12.6, TOP + 0.1, -11.6), yaw: Math.PI },
      eyelet: { pos: at(ex, SEAT + 0.1, ez), yaw: heddleYaw },
    },
    stations: [
      { id: 'start', label: 'Toll arch', detail: 'Where the road used to come in' },
      { id: 'oakum', label: "Mother Oakum's", detail: 'Soup, a bed, a kettle on the roof' },
      { id: 'loft', label: "Quillon Tace's loft", detail: 'Up the stair, under the thimble' },
      { id: 'gate', label: 'The lace gate', detail: 'Sexton Hob, and the way to the Sampler' },
    ],
    vista: { pos: at(3.4, 1.7, 16.4), look: at(0.7, 6.6, -10) },
    floor: -24,
    bounds: new T.Box3(at(-22, -12, -50), at(22, 30, 40)),
    sheltered: true,
    calm: 0,
    ambience: 'hub',
    update(dt) {
      step(dt);
      late.update(dt);
      deep.visible = game.camera.position.y < 0;
    },
  };
  return area;
};
