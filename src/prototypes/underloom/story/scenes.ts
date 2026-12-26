/**
 * Scripted moments by name. A room arms one with `scene(room, id, props)`, and it plays when the story allows and the room asks:
 *
 *   const meet = scene(room, 'snell.hat', { at: { snell: room.mark('gap') } });
 *   await meet.play();                      // now, if it may
 *   scene(room, 'wake', { on: 'enter' });   // by itself, when the hero steps in
 *
 * What each needs is written beside it in scenes/*.ts. Anything it isn't given it does without.
 */
import * as T from 'three';
import { root } from '../game/bus';
import type { Loom } from '../game/game';
import type { Entity, Game, V3 } from '../game/types';
import type { Room } from '../world/types';
import { Director, type MomentOptions, type Stage } from './director';
import { now, type Now } from './now';
import { spotOf, type Spot, type Standing } from './people';

export interface Props {
  /** Who it is about, when the room made them itself: a boss, say. */
  who?: Entity | Standing | null;
  /** Places it knows by name: where somebody stands, where the picture is taken from. */
  at?: Record<string, Spot>;
  /** Plays by itself: as the hero steps in, or comes this near to `at.here`. */
  on?: 'enter' | number;
}
/** What a scene is given to work with. */
export interface Board {
  room: Room;
  game: Game;
  n: Now;
  who: Entity | null;
  /** A place by name, or where the hero is. */
  at(name: string): V3;
  yaw(name: string): number;
  has(name: string): boolean;
}
export interface SceneDef extends MomentOptions {
  /** Only while this holds. */
  when?(n: Now): boolean;
  /** Every time, not once in a lifetime. */
  again?: boolean;
  /** For whoever builds the room. */
  needs?: string;
  /** False when it couldn't be played after all, because nobody was there to play it: then it is still to come. */
  run(s: Stage, b: Board): Promise<void | false>;
  /** True for good once it has been seen, skipped or cut off half way. */
  after?(game: Game, b: Board): void;
}
export type SceneBook = Record<string, SceneDef>;

/** Loaded when the first one is armed. */
let book: Promise<SceneBook> | null = null;
export const scenes = () => (book ??= import('./scenes/index').then((m) => m.scenes));

export const directorOf = (game: Game) => {
  const real = root(game);
  return (real.director ??= new Director(real)) as Director;
};
const key = (id: string) => 'scene.' + id;
export const seen = (game: Game, id: string) => !!game.save.flags[key(id)];

export interface Armed {
  readonly id: string;
  /** Would it play, if asked? */
  ready(): Promise<boolean>;
  /** Resolves when it is over. False if it didn't play: seen before, not its time, or something else is going on. */
  play(): Promise<boolean>;
}
export function scene(room: Room, id: string, props: Props = {}): Armed {
  const game = room.game,
    def = scenes().then((all) => {
      if (!all[id]) console.error(`underloom: there is no scene '${id}'. There is: ${Object.keys(all).join(', ')}`);
      return all[id] as SceneDef | undefined;
    });
  const who = () => (props.who && 'settle' in props.who ? props.who.entity : (props.who as Entity | null | undefined)) ?? null;
  const board = (): Board => ({
    room,
    game,
    n: now(game),
    who: who(),
    has: (name) => !!props.at?.[name] || room.has(name),
    at: (name) => (props.at?.[name] ? spotOf(room, props.at[name]).at : room.has(name) ? room.mark(name).at.clone() : new T.Vector3().copy(game.player.pos)),
    yaw: (name) => (props.at?.[name] ? spotOf(room, props.at[name]).yaw : room.has(name) ? room.mark(name).yaw : game.player.yaw),
  });
  const may = (d: SceneDef | undefined) => !!d && (d.again || !seen(game, id)) && (!d.when || d.when(now(game)));
  let on = false;
  const armed: Armed = {
    id,
    ready: async () => may(await def) && !directorOf(game).on,
    async play() {
      const d = await def;
      if (on || !d || !may(d)) return false;
      on = true;
      // They may be on their way: a room you have only just come into fetches whoever is in it now.
      if (props.who && 'settle' in props.who && !props.who.entity) await props.who.settle().catch(() => null);
      const b = board();
      let began = false;
      try {
        const whole = await directorOf(game).play(async (s) => {
          began = true;
          if ((await d.run(s, b)) === false) began = false;
        }, d);
        if (whole && !began) return false;
        // The room may have been left behind by now, so it is the game itself that is asked.
        const all = root(game);
        if (began && !all.signal.aborted) {
          all.save.flags[key(id)] = (all.save.flags[key(id)] ?? 0) + 1;
          d.after?.(all, b);
          (all as Loom).persist();
        }
        return whole;
      } finally {
        on = false;
      }
    },
  };
  if (props.on === 'enter') {
    let wait = 0;
    room.onEnter(() => (wait = 0.35));
    room.every((dt) => {
      // Once the picture has settled from the door.
      if (wait > 0 && (wait -= dt) <= 0) void armed.play();
    });
  } else if (typeof props.on === 'number') {
    const near = props.on;
    let hush = 0;
    room.every((dt) => {
      if ((hush -= dt) > 0 || game.player.pos.distanceTo(board().at('here')) > near) return;
      hush = 2;
      void armed.play();
    });
  }
  return armed;
}
