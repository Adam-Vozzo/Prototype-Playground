import type * as T from 'three';
import { Vector3 } from 'three';
import type { Entity, Game, Tag, V3 } from './types';

let next = 1;
export const newId = () => next++;

/** Fields every entity needs, filled with sane defaults. Spread it, then add your own. */
export function thing(kind: string, node: T.Object3D, tags: Tag[], at: V3 = new Vector3()) {
  return {
    id: newId(),
    kind,
    tags: new Set<Tag>(tags),
    pos: at.clone(),
    vel: new Vector3(),
    yaw: 0,
    radius: 0.3,
    height: 0.6,
    node,
    gone: false,
  };
}

/** Everything alive or loose in the area. */
export class Registry {
  all: Entity[] = [];
  /** Added since the last step. They join in at the start of the next one. */
  waiting: Entity[] = [];
  private scene: T.Object3D;
  constructor(scene: T.Object3D) {
    this.scene = scene;
  }

  add<E extends Entity>(e: E): E {
    this.waiting.push(e);
    if (!e.node.parent) this.scene.add(e.node);
    e.node.position.copy(e.pos);
    return e;
  }
  update(dt: number, game: Game) {
    if (this.waiting.length) this.all.push(...this.waiting.splice(0));
    for (const e of this.all) if (!e.gone) e.update(dt, game);
    if (this.all.some((e) => e.gone)) {
      const keep: Entity[] = [];
      for (const e of this.all) {
        if (!e.gone) keep.push(e);
        else {
          e.dispose?.();
          e.node.removeFromParent();
        }
      }
      this.all = keep;
    }
  }
  /** Entities whose capsule axis comes within r of a point, nearest first. */
  near(p: V3, r: number, tag?: Tag): Entity[] {
    const out: { e: Entity; d: number }[] = [];
    for (const e of this.all) {
      if (e.gone || (tag && !e.tags.has(tag))) continue;
      const y = Math.min(Math.max(p.y, e.pos.y), e.pos.y + e.height);
      const d = Math.hypot(p.x - e.pos.x, p.y - y, p.z - e.pos.z) - e.radius;
      if (d < r) out.push({ e, d });
    }
    return out.sort((a, b) => a.d - b.d).map((o) => o.e);
  }
  tagged(tag: Tag) {
    return this.all.filter((e) => !e.gone && e.tags.has(tag));
  }
  /** Take some out as they are, to be brought back later: a room going to sleep. */
  take(which: (e: Entity) => boolean): Entity[] {
    this.all.push(...this.waiting.splice(0));
    const out: Entity[] = [],
      keep: Entity[] = [];
    for (const e of this.all) (!e.gone && which(e) ? out : keep).push(e);
    this.all = keep;
    return out;
  }
  bring(list: Entity[]) {
    this.all.push(...list);
  }
  /** Remove everything except the player. Used when changing area. */
  clear(keep?: Entity) {
    for (const e of [...this.all, ...this.waiting])
      if (e !== keep) {
        e.dispose?.();
        e.node.removeFromParent();
      }
    this.waiting = [];
    this.all = keep ? [keep] : [];
  }
}
export const focusOf = (e: Entity, out: V3) =>
  e.focus ? e.focus(out) : out.copy(e.pos).setY(e.pos.y + e.height * 0.55);
