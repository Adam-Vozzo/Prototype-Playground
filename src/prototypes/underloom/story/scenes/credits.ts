/** Who was in it. Counted from what the player did, so that no two are quite the same. */
import type { Game } from '../../game/types';
import { set } from '../../people/talk';
import type { Stage } from '../director';
import { now, type Now } from '../now';
import { wet } from '../voices/pim';

export interface Row {
  role: string;
  names: string[];
  portrait?: string;
}
const some = (n: number, one: string, many: string) => (n === 1 ? one : many.replace('#', String(n)));

type Ending = 'hold' | 'finish' | 'tie';
/** The square is in all three endings, even if nobody ever spoke to Pim. */
export function squareAfter(n: Now, end: Ending) {
  if (wet(n)) return end === 'finish'
    ? 'Pim fell asleep on his ledge in the Crown. The square in Selvage was still under water.'
    : 'Pim is still on his ledge in the Crown. The square in Selvage stays under water.';
  if (!n.flag('pim.down')) return '';
  if (!n.is('#drained')) return 'You talked Pim down from the Crown. He took every step himself.';
  return {
    hold: 'Pim cleared the drain. He stands in the dry square with one foot on the first step.',
    finish: 'Pim cleared the drain before he fell asleep. His last dream is of dry feet.',
    tie: 'Pim cleared the drain. This morning he climbed the tower and came down again by himself.',
  }[end];
}

/** In the past tense so these can be true even in the world that went to sleep. */
const favours: Record<string, [string, string]> = {
  'live-nib': ['Mother Oakum', 'The Nib you brought her kept her company by the stove.'],
  'three-readings': ['Quillon Tace', 'After your three readings he filed his own under Thank You.'],
  'one-toll-off': ['Sexton Hob', 'You held one bell still. He listened to the gap.'],
  'sleep-beat': ['The Ha’penny Three', 'Your night at the mill settled their bet. They won and lost.'],
  cousin: ['The three Nibs', 'Their cousin came home and stayed.'],
  'ten-past': ['Mr Gusset', 'He put his side of the clock right.'],
  nest: ['Sexton Hob', 'He lined the nest with the wool you brought.'],
  'hot-dinner': ['Mother Oakum', 'Pim sent his bowl back to her with a note asking for more.'],
  'one-heddle': ['Miss Fathom', 'She marked the length of your walk on the paving.'],
  'as-they-were': ['Quillon Tace', 'Someone bought one of the faces you helped him draw.'],
  'sixth-fleece': ['Teasel Wray', 'She counted all six Fleeces home.'],
  brother: ['Mrs Tarry', 'She brought the empty chair indoors and went to bed.'],
  'his-supper': ['Mrs Ferrule', 'Her husband came home and put his slippers beside hers.'],
  'proper-brown': ['Madder', 'Madder mixed the brown you helped find and put up the awnings.'],
  letter: ['The postman', 'He got a blue reply from Number 9 and took it round.'],
  'rained-on': ['Miss Dibble', 'She watered her beans in drops. Two came up.'],
  reference: ['The Ha’penny Three', 'They framed the reference you got them.'],
  'struck-hat': ['Miss Cloche', 'She could say her hats stood up to lightning.'],
  'what-colour': ['Miss Tuck', 'She dyed the cloth the colour you saw outside.'],
  'one-dance': ['Mr Lisle', 'You danced with his sister Ina. He moved the furniture back and tried the steps at home.'],
};

// An errand can be done without the player ever going back for payment.
// In that case the person may still be waiting to hear how it went.
const unreported: Partial<Record<string, string>> = {
  'three-readings': 'You took three readings for him. He left a space in the drawer.',
  'ten-past': 'You saw the clock move. He was right about the time.',
  nest: 'You gathered the wool. He was still waiting to line the nest.',
  'one-heddle': 'You measured a Heddle’s walk for her.',
  'as-they-were': 'You found all three faces. He had his pen ready.',
  brother: 'You rang for her brother where he stopped.',
  'his-supper': 'Her husband stopped when he smelt the supper you left him.',
  'proper-brown': 'Madder copied your brown, except behind the ears.',
  letter: 'You delivered the letter to Number 9. It landed on the mat.',
  'rained-on': 'You caught the rain. She was still waiting to hear how it fell.',
  reference: 'You got a bow. They wanted it in writing.',
  'what-colour': 'You saw the colour outside. She had the vat ready.',
  'one-dance': 'You found his sister Ina in the Roll and took her hand.',
};

export function helpedByYou(n: Now): [string, string][] {
  const list: [string, string][] = [];
  if (n.is('#farthing')) list.push(['Farthing', 'You lifted the cup. The Three made room in their coat for a fourth.']);
  if (n.flag('sixth.home')) list.push(favours['sixth-fleece']);
  if (n.flag('forgiven.murrey')) list.push(['Master Murrey', 'You told him his neighbours survived. He went home and put the kettle on.']);
  if (n.flag('forgiven.provost')) list.push(['The Provost', 'You told the Provost the warning saved Elsie. Hob softened the bell with a sock.']);
  if (n.flag('forgiven.treadler')) list.push(['The Treadler', 'She went back to look for the flower you found under a jam jar.']);
  if (n.flag('forgiven.reader')) list.push(['The Reader', 'The Reader learnt that the boy on the ice lived because it skipped his card.']);
  for (const [id, entry] of Object.entries(favours)) {
    if (list.includes(entry)) continue;
    const status = n.job(id);
    if (status === 'paid') list.push(entry);
    else if (status === 'done' || (id === 'proper-brown' && n.flag('madder.done'))) list.push([entry[0], unreported[id] ?? entry[1]]);
  }
  return list;
}

export function rows(n: Now, end: 'hold' | 'finish' | 'tie'): Row[] {
  const f = n.save.flags,
    jobs = Object.values(n.save.commissions).filter((x) => x === 'paid' || x === 'done').length,
    out: Row[] = [],
    add = (role: string, ...names: (string | false | 0 | null | undefined)[]) => {
      const list = names.filter((x): x is string => !!x);
      if (list.length) out.push({ role: set(role), names: list.map(set) });
    };
  // The seven who held the edge get a page each before the rest of the roll.
  const people: Record<string, string> = {
    Farthing: 'farthing', 'Teasel Wray': 'wray', 'Master Murrey': 'murrey', 'The Provost': 'provost',
    'The Treadler': 'treadler', 'The Reader': 'reader',
  };
  if (end === 'tie' && n.flag('pim.down')) out.push({ role: 'Pim Latchet', names: [squareAfter(n, end)], portrait: 'pim' });
  for (const [who, what] of helpedByYou(n)) {
    add(who, what);
    if (end === 'tie' && people[who]) out[out.length - 1].portrait = people[who];
  }
  add('Ravel', 'themself');
  add('The kitchen', 'Mother Oakum');
  add('Everything known, on small slips', 'Quillon Tace');
  add('One merchant', 'First', 'Third Button Down', 'The Hem', n.is('#farthing') && 'Farthing');
  if (!n.is('#farthing')) add('Lost', 'a tin button, last seen going into Mothwood');
  add('Gate, broom', 'Sexton Hob');
  if (n.met('wray')) add('Five Fleeces, and a sixth', 'Teasel Wray', n.flag('sixth.home') ? 'all present' : 'five present');
  if (n.met('pim') || wet(n)) add('Heights', 'Pim Latchet');
  if (n.met('madder')) add('Brown', 'Madder');
  add('The Hands', 'Master Murrey, colours', 'the Provost, strings', 'the Treadler, pedals', 'the Reader, cards');
  if (n.met('snell') || n.is('#finisher')) add('Finishing', 'Mr Snell', n.flag('snell.tea') > 2 && 'also tea');
  if (wet(n)) add('The drain', 'a hat');
  add('Animals', 'none was asked', n.killed('nib') === 0 ? 'no Nib was eaten' : some(n.killed('nib'), 'one Nib was eaten, and is missed', '# Nibs were eaten, and somebody counted'));
  add(
    'You also',
    some(f.deaths ?? 0, 'died once', (f.deaths ?? 0) === 0 ? 'never died, and nobody will believe you' : 'died # times, and got up'),
    jobs > 0 && some(jobs, 'did somebody a favour', 'did people # favours'),
    (n.save.kit?.pages.length ?? 0) > 0 && some(n.save.kit!.pages.length, "read one thing that wasn't yours", "read # things that weren't yours"),
  );
  add('Still to be collected', n.save.lint > 0 && `${n.save.lint} lint`, 'one bowl, washed');
  if (end === 'hold') add('Held by', 'you');
  if (end === 'finish') add('The next cloth', 'is being put on');
  if (end === 'tie') add('With hold of an edge', 'everybody above');
  add('Thank you', 'for playing');
  return out;
}
/** They go by over whatever is in the picture. Skipping skips them too. */
export async function credits(s: Stage, game: Game, end: 'hold' | 'finish' | 'tie') {
  if (s.skipped) return;
  const n = now(game), square = squareAfter(n, end), helped = helpedByYou(n);
  if (square && end !== 'tie') await s.caption(square, 5.4);
  if (!helped.length && !n.flag('pim.down')) {
    await s.caption('Nobody came home with you. Farthing was still under the cup. Wray counted five Fleeces.', 5.4);
  }
  if (s.skipped) return;
  const list = rows(n, end),
    secs = 9 + list.length * 2.6 + helped.length * 2;
  await s.credits(list, secs);
}
