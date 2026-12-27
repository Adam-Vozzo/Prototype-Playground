/** Everybody the hero has met, for the logbook: who they are in a line, and what they want. `said` is added once it is true. */
import type { Now } from './now';
import { whereIs } from './where';

export interface Folk {
  name: string;
  line: string;
  /** The latest thing worth knowing of them. */
  said?(n: Now): string;
}
export const folk: Record<string, Folk> = {
  oakum: {
    name: 'Mother Oakum',
    line: 'A kitchen, mostly. Feeds a hundred and thirty-six, by her count.',
    said: (n) => (n.is('#truth') ? 'Does a double knot, because her hands are not what they were.' : n.flag('oakum.lit') ? 'Went out, and was lit again. Small hands.' : n.is('#treadler') ? 'Has gone out. It aches.' : n.flag('told.wray') && !n.met('wray') ? "Teasel Wray hasn't been down for her tea." : 'Leaves a bowl out. Never says for whom.'),
  },
  quillon: {
    name: 'Quillon Tace',
    line: 'Keeps the book. Five pairs of spectacles, four hands, one of them free.',
    said: (n) => ({ 'cards.reading': 'Is reading to somebody, and doing the voices.', 'cards.copyists': 'Has taken the bed by the window, and stopped writing things down.', 'creel.counting': 'Has gone on an expedition. Two hundred metres, and a bun.' }[whereIs(n, 'quillon') ?? ''] ?? (n.flag('quillon.sent') && n.hands > 0 ? 'Sent you to do it. Would like that written down.' : n.is('#caught') || n.hands ? 'Has never been further than the pump, and has worked something out.' : 'Has written to everybody he knows with a hook.')),
  },
  threes: {
    name: "The Ha'penny Three",
    line: 'One merchant. They would like that to be clear.',
    said: (n) => (n.is('#farthing') ? 'Four of them, in one coat. A Penny.' : n.been('moth.market') ? 'One of them has gone to ask about something, and will not say what.' : n.met('farthing') ? 'Have never heard of any Farthing. They say it very loud.' : 'Were four buttons on the coat, once. There is a thread where the last one was.'),
  },
  hob: {
    name: 'Sexton Hob',
    line: 'A Beadle who stopped. Minds the gate, and two eggs.',
    said: (n) => (n.is('#provost') ? 'Rings the Toll, with his own arm, as if he were knocking on a door.' : n.flag('hob.comes') ? 'Has gone up to the Court, to say what he should have said.' : whereIs(n, 'hob') === 'harness.refectory' ? 'Followed you up, and got as far as the tables.' : 'Left the Harness in the middle of supper, and never said why.'),
  },
  wray: {
    name: 'Teasel Wray',
    line: 'Combs the Fleeces, and knows each by its complaint. Shouts, on account of the wind.',
    said: (n) => (n.flag('sixth.home') ? 'Six on the green. Has stopped counting them.' : n.is('#row') ? 'Went back up. One of them never came in.' : n.flag('wray.down') ? 'Is only in Selvage until they have eaten.' : 'Has been on her way down for her tea for nine years.'),
  },
  pim: {
    name: 'Pim Latchet',
    line: 'Steeplejack. Has been up everything, and never climbed down any of it.',
    said: (n) => (n.flag('pim.down') ? 'Came down. He went first, so as to see where your feet went.' : whereIs(n, 'pim') === 'crown.loft' ? 'Is in the loft, with his name on the wall, not crossed off.' : whereIs(n, 'pim') === 'harness.crownstair' ? 'Wants to stand on the top. Of anything, but mostly of this.' : 'Is not stuck. He is having a look at it.'),
  },
  madder: {
    name: 'Madder',
    line: "Went into the vat at nine, and came out like paper. Doesn't say much. Sweeps.",
    said: (n) => (n.flag('madder.done') ? 'Brown. Behind the ears as well, as of Tuesday.' : n.is('#dyer') ? 'Is doing the awnings, and keeps looking at their own hands.' : 'Would like to be a nice brown.'),
  },
  farthing: {
    name: 'Farthing',
    line: 'A Nib with a notch in the brim. Goes ahead, stops, looks round, and taps a foot.',
    said: (n) => (n.is('#farthing') ? 'Home. Has the bottom of the coat, and says it is the best bit.' : n.is('#arrived') ? "Was going to buy a button. Hasn't come back for supper." : 'Was given a list, and you are on it.'),
  },
  snell: {
    name: 'Mr Snell',
    line: 'Tall. Folds his hands. Always sorry, and always means it.',
    said: (n) => (n.is('#finisher') ? 'Has put the scissors down. He is not sure what one does with one\'s hands.' : n.is('#truth') ? 'The Finisher. When a cloth is done, he cuts it. He has waited eleven generations for this one, and has never once raised his voice.' : n.said('snell', 'bench') ? 'Knows good cloth. Offers tea.' : 'Cut the thread you were on. Asked first.'),
  },
  murrey: { name: 'Master Murrey', line: 'The Dyer. Black, from never throwing a colour away.', said: (n) => (n.flag('forgiven.murrey') ? 'Went in and turned the kettle off. Then he turned it on again.' : 'Will not look at the street.') },
  provost: { name: 'The Provost', line: 'Keeper of the strings. A bell, with one long arm, and nobody in it.', said: (n) => (n.flag('forgiven.provost') ? 'Has opened a letter. It said thank you, near the bottom.' : 'Has two hundred and eleven letters, and thinks they are all the same one.') },
  treadler: { name: 'The Treadler', line: 'Keeper of the pedals. The size of a house, and most of it tail.', said: (n) => (n.flag('forgiven.treadler') ? 'Goes round and round, for the pleasure of it.' : n.said('treadler', 'tail') ? 'Keeps looking round at her tail.' : n.is('#treadler') ? 'Thinks her legs have gone to sleep.' : 'Is holding her breath.') },
  reader: { name: 'The Reader', line: 'Reader of cards. All fingers, and eyes that go from side to side.', said: (n) => (n.flag('forgiven.reader') ? 'Let eleven people off, and a cat, and did not know it had.' : n.is('#reader') ? "Doesn't know what happens next. Says it is very wide." : 'Knows what you had for tea.') },
};
