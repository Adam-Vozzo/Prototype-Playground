/** Who was in it. Counted from what the player did, so that no two are quite the same. */
import type { Game } from '../../game/types';
import { set } from '../../people/talk';
import type { Stage } from '../director';
import { now, type Now } from '../now';

export interface Row {
  role: string;
  names: string[];
}
const total = (r: Record<string, number>, sort: string) => Object.entries(r).reduce((n, [k, v]) => n + (k.startsWith(sort) ? v : 0), 0);
const some = (n: number, one: string, many: string) => (n === 1 ? one : many.replace('#', String(n)));

export function rows(n: Now, end: 'hold' | 'finish' | 'tie'): Row[] {
  const f = n.save.flags,
    out: Row[] = [],
    add = (role: string, ...names: (string | false | 0 | null | undefined)[]) => {
      const list = names.filter((x): x is string => !!x);
      if (list.length) out.push({ role: set(role), names: list.map(set) });
    };
  add('Ravel', 'themself');
  add('The kitchen', 'Mother Oakum');
  add('Everything known, on small slips', 'Quillon Tace');
  add('One merchant', 'First', 'Third Button Down', 'The Hem', n.is('#farthing') && 'Farthing');
  if (!n.is('#farthing')) add('Lost', 'a tin button, last seen going into Mothwood');
  add('Gate, broom', 'Sexton Hob');
  if (n.met('wray')) add('Five Fleeces, and a sixth', 'Wray Teasel', n.flag('sixth.home') ? 'all present' : 'five present');
  if (n.met('pim')) add('Heights', 'Pim Latchet', !n.flag('pim.down') && 'who is still up there');
  if (n.met('madder')) add('Brown', 'Madder');
  add('The Hands', 'Master Murrey, colours', 'the Provost, strings', 'Nan, pedals', 'the Reader, cards');
  if (n.met('snell')) add('Finishing', 'Mr Snell', n.flag('snell.tea') > 2 && 'also tea');
  add('Animals', 'none was asked', n.killed('nib') === 0 ? 'no Nib was eaten' : some(n.killed('nib'), 'one Nib was eaten, and is missed', '# Nibs were eaten, and somebody counted'));
  add(
    'You also',
    some(f.deaths ?? 0, 'died once', (f.deaths ?? 0) === 0 ? 'never died, and nobody will believe you' : 'died # times, and got up'),
    Object.values(n.save.commissions).filter((x) => x === 'paid').length > 0 && some(Object.values(n.save.commissions).filter((x) => x === 'paid').length, 'did somebody a favour', 'did people # favours'),
    (n.save.kit?.pages.length ?? 0) > 0 && some(n.save.kit!.pages.length, "read one thing that wasn't yours", "read # things that weren't yours"),
    total(f, 'ate.') > 0 && some(total(f, 'ate.'), 'ate once', 'ate # things, not all of them food'),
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
  const list = rows(now(game), end),
    secs = 9 + list.length * 2.6;
  if (game.ui.credits) await game.ui.credits(list, secs);
  else
    for (const r of list) await s.caption(`${r.role}: ${r.names.join(', ')}`, 2.4);
}
