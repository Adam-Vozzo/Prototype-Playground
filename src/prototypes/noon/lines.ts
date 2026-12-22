/** What a place says for itself when you get there on another day. Today's words are on the place. */
import type { Day } from './time';

const LINES: Record<string, Partial<Record<Day, string>>> = {
  dial: { 0: 'They are still putting it up.', 2: 'It has stopped insisting.' },
  midnight: { 0: 'The same one, from the other side.', 2: 'There is one more after this.' },
  'half-night': { 2: 'It is locked now. You can still look.' },
  'half-day': { 2: 'It is locked now. You can still look.' },
  balance: { 0: 'Someone has only just let go of it.', 2: 'It fell. Up was nearer.' },
  fold: { 2: 'Somebody came back for the map.' },
  moon: { 2: 'They needed it.' },
  room: { 2: 'The light is still on.' },
  level: { 0: 'One end has always been wet.', 2: 'It does not slope here either.' },
  harp: { 0: 'Low notes keep better under water.', 2: 'Your shadow falls the same way tomorrow.' },
  well: { 0: 'It has plenty of water today.', 2: 'The hole has gone. They kept the rings.' },
  sleeper: { 0: 'It lay down here first, and the land came after.', 2: 'Your turn.' },
  spire: { 0: 'It has only its shoulders out.', 2: 'Point down, and in no hurry.' },
  vase: { 0: 'Not broken yet. Not even bought.', 2: 'It cannot make up its mind.' },
  orchard: { 0: 'Planted last week, by the look of them.', 2: 'Ripe.' },
  stair: { 0: 'It was never short.', 2: 'It got tired of waiting for people.' },
  parts: { 0: 'It was whole when they delivered it.', 2: 'It has cut itself out.' },
  arcade: { 0: 'The arches are on order.', 2: 'Every other one is a black note.' },
  table: { 0: 'The table is still coming.', 2: 'They have all got up.' },
  curtain: { 0: 'Nothing behind it yet.', 2: 'You can stop bowing.' },
  follower: { 0: 'It has not noticed you yet.', 2: 'It does not need the groove.' },
  theatre: { 0: 'Dress rehearsal.', 2: 'The seats have gone up to see it from there.' },
  crowd: { 0: 'They have come early.', 2: 'They know you now.' },
  voice: { 0: 'They are listening for something under the water.', 2: 'They have turned round.' },
  nowhere: { 0: 'A stone. Remember where.' },
};
export const lineFor = (id: string, line: string | undefined, day: Day): string => LINES[id]?.[day] ?? (day === 1 || day === 3 ? (line ?? '') : '');
