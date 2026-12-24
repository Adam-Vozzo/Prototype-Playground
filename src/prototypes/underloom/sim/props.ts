import * as T from 'three';
import type { Entity, Game, V3 } from '../game/types';
import { thing } from '../game/registry';
import { Skin } from '../look/materials';
import type { Loom } from '../game/game';

export type PropKind =
  | 'crate'
  | 'oil' // jar of lamp oil: breaks, spreads, burns
  | 'water' // jar of water
  | 'spark' // bulb that shocks when it breaks
  | 'brazier' // standing fire
  | 'gauze' // hanging curtain: hides you, burns, can be cut
  | 'lamp' // hangs on a thread: cut it down
  | 'drum' // bounces you
  | 'bell' // rings when struck, or plunged; opts.pitch 0..1
  | 'bobbin' // rolls and rattles
  | 'lint' // tuft: Nib food, burns fast
  | 'ring' // anchor for the line
  | 'target'; // practice dummy: shows damage, never dies

export interface PropOptions {
  yaw?: number;
  size?: number;
  pitch?: number;
  color?: number;
  /** Hanging things: how far below `at` they hang. */
  drop?: number;
  id?: string;
}
const looks: Record<PropKind, [number, number]> = {
  crate: [0.7, 0x8d7558],
  oil: [0.4, 0x7a5a30],
  water: [0.4, 0x4f7f86],
  spark: [0.3, 0xd8e6c0],
  brazier: [0.6, 0xa8432b],
  gauze: [1.2, 0xd8d0bc],
  lamp: [0.4, 0xffc070],
  drum: [1.4, 0xb06a50],
  bell: [0.7, 0x5f8a78],
  bobbin: [0.4, 0xb08a60],
  lint: [0.3, 0xe6dcc0],
  ring: [0.4, 0xe9b44c],
  target: [0.9, 0xc8b08a],
};
/** STAND-IN props: tinted boxes. Call this from areas; `at` is the resting point (or the hook for hanging things). */
export function prop(game: Game, kind: PropKind, at: V3, opts: PropOptions = {}): Entity {
  const [base, color] = looks[kind],
    s = base * (opts.size ?? 1),
    skin = new Skin(),
    c = new T.Color(opts.color ?? color);
  const g = new T.BoxGeometry(s, s, s).translate(0, s / 2, 0);
  g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: 24 }, () => [c.r, c.g, c.b]).flat(), 3));
  const e: Entity = {
    ...thing(kind, new T.Mesh(g, skin.material(null)), kind === 'ring' ? ['prop', 'anchor'] : ['prop'], at),
    radius: s / 2,
    height: s,
    skin,
    matter: { wet: 0, heat: 0, charge: 0, snared: 0 },
    yaw: opts.yaw ?? 0,
    update(dt) {
      skin.light((game as Loom).light, e.pos, dt);
    },
    hit: kind === 'ring' ? undefined : () => (skin.flash(), 'hurt'),
    dispose() {
      g.dispose();
      skin.dispose();
    },
  };
  return game.things.add(e);
}
/** Something to walk over and gain: 'lint', 'stitch', 'food', or a notion id. */
export function pickup(game: Game, _what: string, at: V3, _count = 1): Entity {
  return prop(game, 'lint', at);
}
/** A den for the hero: a bell to climb into and sleep through the Beat. Opens facing `yaw`. */
export function shelter(game: Game, at: V3, yaw = 0, id = 'shelter'): Entity {
  return prop(game, 'bell', at, { yaw, size: 3, id });
}
/** The commission board. */
export function board(game: Game, at: V3, yaw = 0): Entity {
  return prop(game, 'crate', at, { yaw });
}
