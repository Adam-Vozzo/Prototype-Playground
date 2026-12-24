import * as T from 'three';
import type { Game, ScanCard, Tag, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { thing } from '../../game/registry';
import { Skin } from '../../look/materials';
import { clean, type Matterful } from '../elements';
import type { PropOptions } from '../props';
import type { Body } from './body';
import type { Shape } from './carve';
import { shade } from './shade';
import { goodsSheet } from './sheet';

export interface Goods extends Matterful {
  skin: Skin;
  /** How it moves, if it can. */
  body?: Body;
  /** Light the thing, and its shadow. Call once per update. */
  lit(dt: number): void;
}
/** A mesh or two in a group, lit through one skin. */
export function dress(shape: Shape, skin: Skin, glow = 1): T.Group {
  const node = new T.Group();
  if (shape.body) node.add(new T.Mesh(shape.body, skin.material(goodsSheet())));
  if (shape.glow) node.add(new T.Mesh(shape.glow, skin.material(goodsSheet(), { glow })));
  return node;
}
/** The parts every prop has in common. Spread your own fields over it. `dark` is the strength of its shadow. */
export function goods(game: Game, kind: string, node: T.Object3D, skin: Skin, at: V3, opts: PropOptions, tags: Tag[] = ['prop'], dark = 0.62): Goods {
  const mid = new T.Vector3(),
    light = (game as Loom).light,
    dim = dark ? shade(game, dark) : null;
  const e: Goods = {
    ...thing(kind, node, tags, at),
    name: opts.id,
    yaw: opts.yaw ?? 0,
    skin,
    matter: clean(),
    traits: {},
    lit(dt) {
      // Areas put away whatever is far from the hero.
      if (!node.visible) return dim?.drop();
      skin.light(light, mid.set(e.pos.x, e.pos.y + e.height * 0.6, e.pos.z), dt);
      if (game.solids.geometry) dim?.under(e, e.body?.spec.form === 'box' ? 2 : 1.5, e.body?.mover);
    },
    update(dt) {
      e.lit(dt);
    },
    dispose() {
      dim?.drop();
      skin.dispose();
    },
  };
  node.rotation.y = e.yaw;
  skin.uniforms.uThin.value = 1;
  return e;
}
export const card = (id: string, title: string, sort: string, tone: ScanCard['tone'], text: string, facts?: string[]): ScanCard => ({ id, title, sort, tone, text, facts });
/** Colour of a main part: the area may ask for its own. */
export const main = (opts: PropOptions, fallback: number) => opts.color ?? fallback;
