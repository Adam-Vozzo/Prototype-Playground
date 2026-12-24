import type { Entity, Game, Species, V3 } from '../game/types';
import { thing } from '../game/registry';
import { rigs } from './rigs';
import type { Skin } from '../look/materials';
import type { Loom } from '../game/game';
import * as T from 'three';

export interface SpawnOptions {
  /** Where it sleeps and drags food to. */
  den?: V3;
  /** Points it likes to visit. */
  haunts?: V3[];
  /** Start asleep, tame, etc. */
  mood?: string;
  name?: string;
}
/** STAND-IN creature: ambles in circles and can be killed. The ecology agent owns this file. */
export async function spawn(game: Game, species: Species, at: V3, _opts: SpawnOptions = {}): Promise<Entity> {
  const rig = await rigs[species]();
  const up = new T.Vector3(0, 1, 0),
    mid = new T.Vector3();
  let turn = Math.random() * 6;
  const e: Entity = {
    ...thing(species, rig.node, ['creature'], at),
    radius: rig.size.radius,
    height: rig.size.height,
    lockable: true,
    pogo: true,
    hp: 10,
    hpMax: 10,
    hit(hit, g) {
      e.hp! -= hit.damage;
      rig.flash(1);
      e.vel.addScaledVector(hit.dir, hit.knock);
      if (e.hp! <= 0) {
        e.gone = true;
        g.bus.emit('death', { who: e, by: hit.from, cause: hit.kind });
        return 'dead';
      }
      return 'hurt';
    },
    scan: () => ({ id: species, title: species, sort: 'FAUNA', tone: 'alive', text: 'It has not been described yet.' }),
    update(dt, g) {
      turn += dt * 0.4;
      e.yaw = turn;
      e.vel.x += (Math.sin(turn) * 1.2 - e.vel.x) * dt * 4;
      e.vel.z += (Math.cos(turn) * 1.2 - e.vel.z) * dt * 4;
      e.vel.y -= 30 * dt;
      const r = g.solids.move(e.pos, e.vel.clone().multiplyScalar(dt), Math.min(e.radius, 0.5), Math.max(e.height, 1), { step: 0.4, snap: 0.3 });
      if (r.grounded) e.vel.y = 0;
      rig.node.position.copy(e.pos);
      rig.node.rotation.y = e.yaw;
      (rig as unknown as { skin?: Skin }).skin?.light((g as Loom).light, mid.copy(e.pos).setY(e.pos.y + e.height * 0.6), dt);
      rig.update({ dt, time: g.time, pos: e.pos, vel: e.vel, yaw: e.yaw, up, grounded: r.grounded, act: 'walk', actPhase: 0, actTime: 0, look: null, mood: 0, dead: false, carrying: false });
    },
    dispose() {
      rig.dispose();
    },
  };
  void game;
  return game.things.add(e);
}
