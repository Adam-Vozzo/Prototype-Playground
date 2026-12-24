import * as T from 'three';
import type { Area, AreaBuilder } from '../game/types';
import { palettes } from './palettes';
import { spawn } from '../fauna/fauna';

/** STAND-IN testing space. The sampler agent owns this file and areas/sampler/. */
export const build: AreaBuilder = async (game, m) => {
  m.box(0, -1, 0, 60, 1, 60, { tex: 'concrete', tint: 0xb4aebc, uv: 6 });
  for (let i = 0; i < 6; i++) m.ledge(-12 + i * 4, i * 1.2, -12, 3, 0.5, 3, { tex: 'concrete', tint: 0xc4bcc4 });
  m.box(16, 0, 0, 2, 12, 20, { tex: 'cork', tint: 0xb08a60, solid: 'cork', uv: 1.5 });
  m.box(10, 0, 14, 6, 0.6, 6, { tex: 'cloth', tint: 0xb06a50, solid: 'drum' });
  m.lamp(0, 4, -4, 0xffc070, 14, 1);
  const st = { tex: 'stone', tint: 0xb0a8b0, foot: 0.4 };
  m.lathe(-6, 0, -4, [[0, 1], [1, 1.2], [2, 0.6], [3, 0.8]], 8, { ...st, tex: 'verdigris' });
  m.bar([-3, 0, -4], [-1, 3, -4], 0.15, { tex: 'rust', tint: 0xa8432b });
  m.arch(2, 0, -5, 6, 5, 2.4, 3.2, 0.8, st);
  m.at(7, 0, -6, 0.5, () => m.stairs(0, 0, 0, 2, 0.3, 0.4, 6, st));
  m.prism([[-10, 2], [-8, 3], [-9, 0]], 0, 2, st);
  m.cable([-6, 3, -4], [2, 5, -5], 0.8, 0.04, { tint: 0x26222e }, true);
  m.card(0, 0, 3, 2, 1.2, 0.3, { tex: 'grass', tint: 0x8a9a78, sway: true });
  m.clip(0, 0, 0, 1, 1, 1);
  const at = (x: number, z: number) => new T.Vector3(x, 0.2, z);
  await Promise.all([spawn(game, 'nib', at(-4, 4)), spawn(game, 'nib', at(-6, 3)), spawn(game, 'shuttlejaw', at(-10, 8)), spawn(game, 'beadle', at(6, 6)), spawn(game, 'heddle', at(-18, -16)), spawn(game, 'snips', at(2, -8))]);
  const area: Area = {
    id: 'sampler',
    title: 'The Sampler',
    subtitle: 'Where every stitch is tried first',
    palette: palettes.sampler,
    spawns: { start: { pos: new T.Vector3(0, 0.1, 10), yaw: Math.PI } },
    floor: -14,
    bounds: new T.Box3(new T.Vector3(-30, -2, -30), new T.Vector3(30, 20, 30)),
    calm: 0,
    ambience: 'sampler',
  };
  return area;
};
