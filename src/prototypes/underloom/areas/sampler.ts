import * as T from 'three';
import type { Area, AreaBuilder } from '../game/types';
import { palettes } from './palettes';
import { beat } from './sampler/beat';
import { chain } from './sampler/chain';
import { cross } from './sampler/cross';
import { depths, linen, needle, wall } from './sampler/frame';
import { hub } from './sampler/hub';
import type { Yard } from './sampler/kit';
import { knot } from './sampler/knot';
import { frenchKnots } from './sampler/knots';
import { ladder } from './sampler/ladder';
import { running } from './sampler/running';
import { stations } from './sampler/stations';
import { terrarium } from './sampler/terrarium';

/** The Sampler: a testing yard laid out as the cloth on which stitches are practised. See areas/sampler/plan.ts for the map. */
export const build: AreaBuilder = async (game, m, _breath, spawn?: string) => {
  if (spawn === 'opening') return (await import('./sampler/opening')).opening(game, m);
  const y: Yard = { game, m, spawns: {}, every: [], off: [], small: [] };
  wall(y);
  needle(y);
  depths(y);
  await hub(y);
  beat(y);
  running(y);
  ladder(y);
  chain(y);
  cross(y);
  knot(y);
  linen(y);
  await terrarium(y);
  frenchKnots(y);

  const eye = new T.Vector3();
  let turn = 0;
  const area: Area = {
    id: 'sampler',
    title: 'The Sampler',
    subtitle: 'Where every stitch is tried first',
    palette: palettes.sampler,
    spawns: y.spawns,
    stations: stations.map((s) => ({ id: s.id, label: s.name, detail: s.blurb })),
    vista: { pos: new T.Vector3(9, 7, 62), look: new T.Vector3(-6, 9, 0) },
    floor: -26,
    // Animals keep to the pit and the Terrarium.
    bounds: new T.Box3(new T.Vector3(-17, -19, -23), new T.Vector3(59, 5, 25)),
    calm: 480,
    ambience: 'sampler',
    update(dt, g) {
      for (const f of y.every) f(dt, g);
      // Small things a long way off are a few grey pixels in the haze: don't draw them.
      if (++turn % 12) return;
      eye.copy(g.camera.position);
      for (let i = y.small.length - 1; i >= 0; i--) {
        const e = y.small[i];
        if (e.gone) y.small.splice(i, 1);
        else e.node.visible = e.pos.distanceToSquared(eye) < 46 * 46;
      }
    },
    dispose() {
      for (const f of y.off) f();
    },
  };
  return area;
};
