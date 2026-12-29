/**
 * The third ending is off the road the thread knows: it takes everybody. Nothing hints at that until one has stood at the last row and has said they will go
 * back for them. From then on the thread leads to whoever is still missing, whoever is nearest first, and each time to the next thing that can be done about
 * it: what was left lying for a Hand before the Hand, the bell before the sheep. When they are all there, to the last row again.
 */
import { timetable } from '../world/regions/selvage/timetable';
import { absent, canTie, corners, type Corner, type Hand, type Now } from '../story/now';
import { whereIs } from '../story/where';
import type { Goal } from './goals';

/** What each Hand has never been shown: the page (story/now.ts `page`), where it lies, and where the Hand sits since the fight. */
const proof: Record<Hand, { page: string; item: string; lies: string; sits: string }> = {
  murrey: { page: 'tide', item: 'dy-page-tide', lies: 'dye.tidemark', sits: 'dye.redroom' },
  provost: { page: 'stopped', item: 'ha-page-stopped', lies: 'harness.stopped', sits: 'harness.court' },
  treadler: { page: 'lowroad', item: 'tr-page-road', lies: 'treadles.lowroad', sits: 'treadles.foot' },
  reader: { page: 'misfile', item: 'ca-page-misfile', lies: 'cards.misfile', sits: 'cards.reading' },
};
/** Never met: whether somebody is still missing is asked of the story, not of an event. */
const done = '#corner';

function next(c: Corner, n: Now): Omit<Goal, 'id' | 'done'> {
  switch (c) {
    case 'farthing':
      return { room: 'moth.farthing', at: { find: (all) => all.filter((e) => e.kind === 'cup' && e.interact) } };
    case 'pim':
      return { room: whereIs(n, 'pim')!, at: { person: 'pim' } };
    case 'sixth':
      // It comes to a bell of one's own, and to nothing else.
      return n.is('toll') ? { room: 'drifts.walk', at: { find: (all) => all.filter((e) => 'sixth' in e) } } : { room: 'harness.court', at: { item: 'toll' } };
    default: {
      const { page, item, lies, sits } = proof[c];
      if (n.page(page)) return { room: sits, at: { person: c } };
      // The Provost's is up in one of the bells, whichever is rung first.
      if (c === 'provost') return { room: lies, at: { find: (all) => ((there) => (there.length ? there : all.filter((e) => e.planned?.startsWith('wool'))))(all.filter((e) => e.planned === item)) } };
      return { room: lies, at: { item } };
    }
  }
}
// Seven friends pull the car up the final stretch of track. Never skip Mr Snell.
export const hookRide = (n: Now) => (!!n.flag('end.back') || n.been('reed.hook')) && !n.flag('end.tie') && n.is('#finisher') && canTie(n);

/** Where to go for whoever is missing, or null while nobody has asked for that. Each keeps its id until they are there. */
export function back(n: Now): Goal[] | null {
  if ((!n.flag('end.back') && !hookRide(n)) || n.flag('end.tie')) return null;
  const gone = absent(n);
  if (!gone.length) {
    const hook: Goal = { id: 'back', room: 'reed.hook', done, at: { thing: 'edge' } };
    // Compare the bells with the walk itself. At the Reed keep the short walk to the thread.
    const rides = hookRide(n) ? timetable(n.is).map(({ room }): Goal => ({
      id: 'back', room, done, at: { find: (all) => all.filter((e) => e.kind === 'bell-pull' && !!e.interact) },
    })) : [];
    return [hook, ...rides];
  }
  return gone.map((c) => ({ id: 'back.' + c, done, ...next(c, n) }));
}
/** Which of them it went for last, as a number for the save, and back again. */
export const keep = (id: string) => corners.indexOf(id.slice(5) as Corner) + 1;
export const kept = (k: number) => 'back.' + corners[k - 1];
