/**
 * Putting people in rooms. A room says where there is somewhere to stand; `where.ts` says who is standing there today. Nobody arrives or
 * leaves while you can see them: they are there when you come in, and when you look round again they've gone.
 */
import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import { person as body } from '../people/people';
import type { Who } from '../people/talk';
import type { Mark, P3, Room } from '../world/types';
import { follows, lead } from './farthing';
import { now } from './now';
import { stay } from './where';

export type Spot = V3 | P3 | Mark;
export interface PersonOptions {
  /** Which way they face, when the spot doesn't say. */
  yaw?: number;
  /** Farthing: the way through the room, first to last, ending at the door they want you to take. */
  route?: Spot[];
  /** Farthing: may they go on to the i-th place of it yet? Left out, as soon as the hero is there. */
  go?(i: number): boolean;
  /** Someone is there on other terms: everyone who was helped, at the end of the row. */
  when?(): boolean;
}
/** Whoever may or may not be there. `entity` comes and goes. */
export interface Standing {
  readonly entity: Entity | null;
  /** Have a look now, without waiting for the player to turn their back. */
  settle(): Promise<Entity | null>;
}
/** The parts of a Room this needs, so that the old town can use it too. */
export type Place = Pick<Room, 'id' | 'game' | 'p' | 'every' | 'off'>;

export const spotOf = (room: Pick<Room, 'p'>, s: Spot, yaw = 0): { at: V3; yaw: number } =>
  Array.isArray(s) ? { at: room.p(...s), yaw } : 'at' in s ? { at: s.at.clone(), yaw: yaw || s.yaw } : { at: s.clone(), yaw };

const ball = new T.Sphere(),
  frustum = new T.Frustum(),
  m4 = new T.Matrix4();
/** Could the player see somebody standing here, if they were? */
function watched(room: Place, at: V3, tall: number) {
  const { camera, solids } = room.game;
  ball.center.copy(at).y += tall / 2;
  ball.radius = tall * 0.7;
  if (camera.position.distanceTo(at) > 70) return false;
  if (!frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(ball)) return false;
  return solids.sight(camera.position, ball.center);
}

/** Puts them there if the story says they are in that room now, and nobody otherwise. `await` it in `live`. */
export async function person(room: Place, who: Who, spot: Spot, opts: PersonOptions = {}): Promise<Standing> {
  const { at, yaw } = spotOf(room, spot, opts.yaw),
    story = () => stay(now(room.game), who, room.id),
    // There is only one Farthing on the way, and whose room is next has to wait for them.
    guide = who === 'farthing' && !!opts.route,
    way = [at, ...(opts.route ?? []).map((s) => spotOf(room, s).at)],
    turn = () => (guide ? follows(room, way, (p) => watched(room, p, 0.6)) : 'here');
  let e: Entity | null = null,
    dressed: string | undefined,
    busy: Promise<Entity | null> | null = null,
    unseen = 0,
    seen = -9;
  async function settle(): Promise<Entity | null> {
    if (busy) return busy;
    const from = turn(),
      here = !from ? null : opts.when ? (opts.when() ? { dressed: undefined } : null) : story();
    if (e?.gone) e = null;
    if (!!here === !!e && here?.dressed === dressed) return e;
    if (e) {
      e.gone = true;
      e = null;
    }
    dressed = here?.dressed;
    if (!here) return null;
    busy = (async () => {
      try {
        const made = await body(room.game, who, at, yaw, dressed);
        if (room.game.signal.aborted) return null;
        e = made;
        if (who === 'farthing') lead(room, made, way.slice(1), { from: from instanceof T.Vector3 ? from : undefined, go: opts.go });
        return e;
      } finally {
        busy = null;
      }
    })();
    return busy;
  }
  room.every((dt) => {
    const { time } = room.game,
      asleep = time - seen > 1;
    seen = time;
    if (busy || (e && room.game.ui.talking === e) || room.game.director?.on) return;
    // The room has only just come into sight, so whatever is true now has been true all along.
    if (asleep) return void settle();
    if (guide && (!e || e.gone) && story() && turn()) return void settle();
    unseen = watched(room, e?.pos ?? at, 2.6) ? 0 : unseen + dt;
    if (unseen > 1.2) {
      unseen = 0;
      void settle();
    }
  });
  await settle();
  return {
    get entity() {
      return e && !e.gone ? e : null;
    },
    settle,
  };
}
