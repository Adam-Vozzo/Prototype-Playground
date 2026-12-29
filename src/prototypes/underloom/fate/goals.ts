/**
 * What the Thread of Fate would have you do next, in the order it would like it. Data only.
 *
 * It never asks for what the game can be finished without, except `tacking` and `ladder`: those two are toys, and early ones are what the
 * first evening is for. Each line says why it stands where it does. An order, not a rule: `choose.ts` passes over what can't be reached yet
 * and takes a later one that is much nearer.
 */
import type { Entity } from '../game/types';
import type { Need } from '../world/types';

export interface Goal {
  id: string;
  room: string;
  /** Met once it is done. */
  done: Need;
  /** What has to be had to do it, besides getting there. */
  needs?: Need;
  /**
   * What the thread ends at: a person, an item lying there, or a thing that is part of the room, by its name or its card. `spot`: a fight, or something to be
   * worked out. There it ends at the threshold: from here it is theirs who came. `find`: whichever of
   * these is nearest (back.ts).
   */
  at: { person: string } | { item: string } | { thing: string } | { spot: 'boss' | 'riddle' } | { find(all: Entity[]): Entity[] };
}
export const goals: Goal[] = [
  // Home over First Fold, then out through the wool wicket at Wray's.
  { id: 'ladder', room: 'moth.casemakers', done: 'ladder', at: { item: 'ladder' } },
  { id: 'tacking', room: 'drifts.fold', done: 'tacking', at: { person: 'wray' } },
  // The line. The Dowager stands before it and both pins and walls are answers to her, so not before those.
  { id: 'dowager', room: 'creel.dowager', done: '#dowager', needs: 'tacking|ladder', at: { spot: 'boss' } },
  { id: 'catch', room: 'creel.run', done: 'catch+#caught', at: { item: 'catch' } },
  // Up through the mooring that the line has just opened: the hat that glides, and the Hand who has to do with it, in the same region.
  { id: 'bell', room: 'harness.bellmaker', done: 'bell', at: { item: 'bell' } },
  { id: 'tuned', room: 'harness.tuning', done: '#tuned', needs: 'bell', at: { spot: 'riddle' } },
  { id: 'provost', room: 'harness.court', done: '#provost', needs: 'bell+#tuned', at: { spot: 'boss' } },
  // It is left lying there when that is over, and nobody should be led away from it.
  { id: 'toll', room: 'harness.court', done: 'toll', needs: '#provost', at: { item: 'toll' } },
  // Toll opens the ear beside the court and breaks the wax at the Lace Stair.
  { id: 'reader', room: 'cards.reading', done: '#reader', needs: 'catch|bell|toll', at: { spot: 'boss' } },
  { id: 'unpick', room: 'cards.lastcard', done: 'unpick', needs: '#reader', at: { item: 'unpick' } },
  // The lamp next, for the dark below it: the Dyeworks are dry land, the Treadles are not.
  { id: 'pumps', room: 'dye.woad', done: '#pumps', needs: 'tacking|catch', at: { spot: 'riddle' } },
  { id: 'wick', room: 'dye.boiler', done: 'wick', at: { item: 'wick' } },
  { id: 'dyer', room: 'dye.redroom', done: '#dyer', needs: 'wick', at: { spot: 'boss' } },
  // Down, and under water. The two treadles in either order; the nearer first.
  { id: 'plumb', room: 'treadles.divingbell', done: 'plumb', at: { item: 'plumb' } },
  { id: 'left', room: 'treadles.left', done: '#left', needs: 'plumb', at: { thing: 'tr-rope' } },
  { id: 'right', room: 'treadles.right', done: '#right', needs: 'plumb', at: { thing: 'tr-vent' } },
  { id: 'treadler', room: 'treadles.foot', done: '#treadler', needs: 'plumb+#left+#right', at: { spot: 'boss' } },
  // Then only the road to the end is left.
  { id: 'truth', room: 'roll.names', done: '#truth', at: { item: 'ro-page-names' } },
  { id: 'row', room: 'roll.core', done: '#row', needs: '#caught+#truth+#dyer+#provost+#treadler+#reader', at: { thing: 'ro-core-thread' } },
  { id: 'kite', room: 'crown.roost', done: '#kite', needs: '#row+bell|#row+catch', at: { spot: 'boss' } },
  { id: 'bias', room: 'crown.roost', done: 'bias', needs: '#row+#kite', at: { item: 'bias' } },
  { id: 'finisher', room: 'reed.fell', done: '#finisher', needs: 'running+catch+unpick', at: { spot: 'boss' } },
  { id: 'end', room: 'reed.hook', done: '#end', needs: '#finisher', at: { thing: 'edge' } },
];
