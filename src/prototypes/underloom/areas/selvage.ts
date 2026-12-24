import * as T from 'three';
import type { Area, AreaBuilder } from '../game/types';
import { thing } from '../game/registry';
import { palettes } from './palettes';

/** STAND-IN hub: a square with a gate. The hub agent owns this file and areas/selvage/. */
export const build: AreaBuilder = async (game, m) => {
  const stone = { tex: 'stone', tint: 0xb09a78, foot: 0.4 };
  m.box(0, -1, 0, 40, 1, 40, { tex: 'tile', tint: 0xa8957a, uv: 4 });
  for (const [x, z, w, d] of [
    [-12, -10, 8, 8],
    [12, -8, 9, 10],
    [13, 9, 7, 8],
  ])
    m.box(x, 0, z, w, 7, d, stone);
  m.ledge(-8, 0, 8, 4, 1.2, 4, { tex: 'plank', tint: 0x8d7558, solid: 'wood' });
  m.lamp(0, 3, 0, 0xffb060, 12, 1.2);
  const gate = m.place(
    m.part(() => m.box(0, 0, 0, 3, 4, 0.4, { tex: 'verdigris', tint: 0x6fa08c, solid: 'metal' }), true),
    0,
    0,
    -14,
  );
  game.things.add({
    ...thing('gate', new T.Object3D(), ['interact'], new T.Vector3(0, 0, -13)),
    interact: { label: 'Go to the Sampler', radius: 2.5, use: (g) => void g.go('sampler') },
    update() {
      gate.node.position.y = Math.sin(game.time) * 0.02;
    },
  });
  const area: Area = {
    id: 'selvage',
    title: 'Selvage',
    subtitle: 'The edge that does not fray',
    palette: palettes.selvage,
    spawns: { start: { pos: new T.Vector3(0, 0.1, 8), yaw: Math.PI } },
    floor: -12,
    bounds: new T.Box3(new T.Vector3(-20, -2, -20), new T.Vector3(20, 14, 20)),
    sheltered: true,
    calm: 0,
    ambience: 'hub',
  };
  return area;
};
