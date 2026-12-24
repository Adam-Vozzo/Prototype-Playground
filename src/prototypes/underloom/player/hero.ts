import * as T from 'three';
import type { Game, Player } from '../game/types';
import { Skin } from '../look/materials';

export interface Hero {
  node: T.Object3D;
  /** Tip of the Crook, for trails, and the hand that throws. */
  tip: T.Object3D;
  hand: T.Object3D;
  skin: Skin;
  update(dt: number, p: Player, game: Game): void;
  dispose(): void;
}
/** STAND-IN hero: a box with a hat. The hero agent owns this file. */
export async function makeHero(): Promise<Hero> {
  const node = new T.Group(),
    skin = new Skin(),
    mat = skin.material(null);
  const part = (w: number, h: number, d: number, y: number, z: number, col: number) => {
    const g = new T.BoxGeometry(w, h, d);
    const c = new T.Color(col);
    g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: 24 }, () => [c.r, c.g, c.b]).flat(), 3));
    const m = new T.Mesh(g, mat);
    m.position.set(0, y, z);
    node.add(m);
    return m;
  };
  part(0.4, 0.62, 0.28, 0.6, 0, 0x3d4a4a);
  part(0.34, 0.32, 0.32, 1.08, 0, 0xe6dcc0);
  part(0.44, 0.24, 0.44, 1.3, 0, 0x5f8a78);
  part(0.1, 0.1, 0.5, 0.75, 0.35, 0xe9b44c);
  const tip = new T.Object3D();
  tip.position.set(0, 0.75, 0.9);
  node.add(tip);
  return {
    node,
    tip,
    hand: tip,
    skin,
    update(_dt, p) {
      node.position.copy(p.pos);
      node.rotation.y = p.yaw;
      node.scale.y = p.crouch ? 0.7 : 1;
    },
    dispose() {
      skin.dispose();
    },
  };
}
