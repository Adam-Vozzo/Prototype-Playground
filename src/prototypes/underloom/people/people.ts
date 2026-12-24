import * as T from 'three';
import type { Entity, Game, V3 } from '../game/types';
import { thing } from '../game/registry';
import { boxRig } from '../fauna/rigs';
import type { Loom } from '../game/game';

export type Who = 'oakum' | 'quillon' | 'threes' | 'hob';
const box: Record<Who, [number, number, number, number, string]> = {
  oakum: [2.2, 2, 2.2, 0x7a6a4a, 'Mother Oakum'],
  quillon: [0.5, 2.3, 0.5, 0xb8a888, 'Quillon Tace'],
  threes: [0.6, 1.1, 0.5, 0x6a5a6a, "The Ha'penny Three"],
  hob: [1, 2.3, 0.8, 0x4a6a62, 'Sexton Hob'],
};
/** STAND-IN people. The people agent owns this folder. Hob's interaction opens the way to the Sampler. */
export async function person(game: Game, who: Who, at: V3, yaw: number): Promise<Entity> {
  const [w, h, l, color, name] = box[who],
    rig = await boxRig(w, h, l, color)(),
    mid = new T.Vector3();
  const e: Entity = {
    ...thing(who, rig.node, ['npc', 'interact'], at),
    yaw,
    radius: Math.max(w, l) / 2,
    height: h,
    skin: rig.skin,
    interact: { label: 'Talk to ' + name, radius: 2.2, use: (g) => (who === 'hob' ? void g.go('sampler') : void g.ui.talk(e, [{ who: name, text: 'Hm?' }])) },
    update(dt, g) {
      rig.node.position.copy(e.pos);
      rig.node.rotation.y = yaw;
      rig.skin.light((g as Loom).light, mid.copy(e.pos).setY(e.pos.y + h * 0.6), dt);
    },
    dispose: () => rig.dispose(),
  };
  return game.things.add(e);
}
