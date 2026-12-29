/**
 * The way through the world is the player's own, so nothing said may lean on an order. Most lines ask `when`; these are the things said
 * in passing, all over the place, that stop being so. Idle remarks, goodbyes and barks are held against them before they're said
 * (people/talk.ts, people/lines.ts), and tools/underloom/story/orders.mjs holds every line there is against them.
 */
import type { Now } from './now';

export interface Saying {
  who: string;
  room: string;
  /** What the hero says, rather than what is said to them. */
  label?: boolean;
}
interface Rule {
  says: RegExp;
  /** So, as long as this holds. */
  if(n: Now, s: Saying): boolean;
  why: string;
}
const town = 'selvage.town';
/** One of the Three has gone to ask about the fourth, and is not in the coat. */
export const twoOf = (n: Now) => !n.is('#farthing') && n.been('moth.market');
/** Has the hero any business knowing this name? */
export const named = (n: Now, who: string): boolean => n.met(who) > 0 || !!told[who]?.(n);
const told: Record<string, (n: Now) => boolean> = {
  snell: (n) => !!n.flag('told.snell'),
  wray: (n) => !!n.flag('told.wray'),
  farthing: (n) => n.is('#farthing'),
  murrey: (n) => !!n.flag('known.stays') || n.is('#dyer') || n.page('sample') || n.page('tide'),
  provost: (n) => !!n.flag('known.stays') || n.is('#provost') || n.said('hob', 'refectory') || n.page('box'),
  treadler: (n) => !!n.flag('known.stays') || n.is('#treadler') || n.page('lamps') || n.page('chapel'),
  reader: (n) => !!n.flag('known.stays') || n.is('#reader') || n.page('copyists'),
};

export const rules: Rule[] = [
  { says: /quarter to\b/i, if: (n) => !n.is('#row'), why: 'the light has moved on' },
  { says: /nobody goes anywhere|same evening/i, if: (n) => !n.is('#row'), why: 'time goes on now' },
  { says: /\bwhen it blows\b|\bin (that|this) wind\b|since th(e|is|at) wind got up$/i, if: (n, s) => !s.room.startsWith('drifts') || !n.is('#carder'), why: 'the wind in the Drifts has stopped' },
  { says: /climbing towards this town|there is a stitch loose/i, if: (n) => !n.is('#caught'), why: 'the stitch is caught' },
  { says: /the loom is stuck|why the loom's stuck/i, if: (n) => !n.is('#row'), why: 'the loom has moved' },
  { says: /holding her breath/i, if: (n) => !n.is('#treadler'), why: 'she has let it out' },
  { says: /round the fountain|by the fountain/i, if: (n) => !n.is('#treadler') || !!n.flag('pim.down'), why: 'the square is under water' },
  { says: /outside the gate|gate's behind me|swept here|hear the town from here|floor has a lodger/i, if: (_n, s) => s.room === town, why: 'he is not at his gate' },
  { says: /three (more|others) (of us|like us|are) /i, if: (n) => n.hands === 0, why: 'it is not the first' },
  { says: /hanging on\.$|only resting this arm|^see that drop|on one hand here|quite a long way/i, if: (_n, s) => s.room !== town || s.who !== 'pim', why: 'Pim is down on the ground' },
  { says: /sitting down here|only just got down/i, if: (_n, s) => s.room === town || s.who !== 'pim', why: 'Pim is still up there' },
  { says: /\bhen\b/i, if: (n) => n.been('crown.weathercock'), why: 'gives away what is at the top' },
  { says: /\bthrum\b|made you\b|you made me/i, if: (n) => n.is('#truth'), why: 'gives away who made them' },
  { says: /forty-one of us|^all of them\. forty-two\.?$|forty-two in off/i, if: (n) => n.page('tide'), why: 'gives away that the street got out' },
  { says: /sixty-four/i, if: (n) => n.page('lowroad') || n.page('lamps') || n.is('#treadler'), why: 'gives away that they got out' },
];
const labels: [RegExp, string][] = [
  [/Snell/, 'snell'],
  [/Murrey/, 'murrey'],
  [/Provost/, 'provost'],
  [/Treadler/, 'treadler'],
  [/Reader/, 'reader'],
  [/Quillon/, 'quillon'],
  [/Wray/, 'wray'],
  [/Farthing/, 'farthing'],
  [/\bPim\b/, 'pim'],
  [/Madder/, 'madder'],
  [/\bHob\b/, 'hob'],
  [/Oakum/, 'oakum'],
];
/** Why this can't be said now, or null. */
export function untrue(text: string, n: Now, s: Saying): string | null {
  for (const r of rules) if (r.says.test(text) && !r.if(n, s)) return r.why;
  if (s.who === 'The Hem' && twoOf(n)) return 'the Hem is standing outside a cup in Mothwood';
  if (s.label) for (const [re, who] of labels) if (re.test(text) && !named(n, who)) return `the hero has never heard of ${who}`;
  return null;
}
