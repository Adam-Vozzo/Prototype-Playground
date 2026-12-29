/**
 * What the Lens says about a boss. The words about what it is are written here; what it wants, what it is about and what it did last come out of
 * its own plan, so they are true while one reads them. After it is over the same page of the logbook says how it ended.
 */
import type { ScanCard } from '../game/types';
import type { BossId } from './index';
import type { Answer } from './moves';
import type { BossPlan, Fight } from './fight';

interface Page {
  /** The small line over the name. */
  sort: string;
  text: string;
  /** Where a blow does some good. */
  soft: string;
  /** A thing worth knowing that the fight doesn't say out loud. */
  hint?: string;
  /** Said of what is left of it. `let`: it settled, and nobody was beaten. */
  after: string;
  let?: string;
}
const pages: Record<BossId, Page> = {
  straw: { sort: 'PRACTICE', text: 'Boxes, straw and somebody’s coat. It has no opinions, but it has a memory.', soft: 'all of it', after: 'It is leaning. It always leant.' },
  snarl: {
    sort: 'GREAT KNOT',
    text: 'Rope, as big as a cart, and every yard of it tied by accident. Somewhere in the middle is an end that belongs to something else. The harder it holds on, the more of a knot it is.',
    soft: 'the knot itself, while an arm of it lies on the floor',
    hint: 'When it hangs overhead, look for its shadow and not for it',
    after: 'Only rope now, in a heap. You could coil it and hang it up, and one day somebody will.',
  },
  carder: {
    sort: 'ENGINE',
    text: 'A combing engine on a turntable. It was built to pull wool straight, and it has never been told that it is finished. Two hands with wire in the palms, and a lung for whatever won’t come near.',
    soft: 'the wheels painted with red lead, one to each arm, and one at the back. A pin stops one for a while. One swing of the Loom Weight staves it in, and its arm drops',
    hint: 'It turns slowly. You don’t',
    after: 'Stopped. There is a tuft of clean wool still in one hand, combed as straight as anything ever was.',
  },
  dowager: {
    sort: 'SHEARS · ELDEST',
    text: 'The oldest pair of scissors there is, in mourning for her edge. All the Shears in the Creel are daughters of hers. She was made to cut to length, and nobody has given her a length in eleven generations.',
    soft: 'her head and neck, while her points are stuck in the boards',
    hint: 'Stand in the red loop. Dodge as she snips. The chandelier will fall on her. A Gaff can hook her trailing bobbin',
    after: 'She sits with her blades crossed in front of her. It is very quiet without the snipping.',
    let: 'She let you by. She is still looking at the end of your scarf, but she has folded her blades.',
  },
  provost: {
    sort: 'BELL',
    text: 'A bell four metres tall that was hung to say when. Nobody has asked it when for a long time, so it listens instead, and by now it can hear a stitch being dropped two floors down.',
    soft: 'plunge on its crown when it tips over',
    hint: 'Dash as it leans back. It falls on the sound you left behind. A blow with the Baize Muffle tips it too',
    after: 'It hangs still. If you put your hand on it, it hums, a very little, and stops when it notices.',
    let: 'It is listening to somebody else now. It seems to like that better.',
  },
  murrey: {
    sort: 'DYER · ONE OF FOUR HANDS',
    text: 'He has been dyed so often that he has come out black. He stands up to the waist in his last vat, punts it about with a paddle, and would sooner explain the colours to you than do what he is doing.',
    soft: 'the vat, when he leans on his paddle',
    hint: 'Knock a pot of a different colour into his vat. Beeswax sheds thrown dye and waves, but steam still burns',
    after: 'He is letting things dry. He says that is most of it, really, and always was.',
  },
  treadler: {
    sort: 'TREADLER · ONE OF FOUR HANDS',
    text: 'She holds the last pedal down, so that the loom cannot go, and she is holding her breath. She has been down here so long that she has a tail, and nobody has told her.',
    soft: 'her good ear, at the top of her. No blow hurts her. She has to hear you',
    hint: 'Climb where the seam is lit: tail, lap, arm, ear. Then stay by the lamp, knock on it, or best of all ring your hat',
    after: 'She has let go of the pedal and gone for a swim. She keeps looking round to see what is following her.',
  },
  reader: {
    sort: 'READER · ONE OF FOUR HANDS',
    text: 'Very thin, very old, and a card in every hand. It read the cloth out loud, row by row, and one day it read on ahead. It has never been surprised, and it has begun to be afraid that it might be.',
    soft: 'the gown as it deals, or while it gathers its cards',
    hint: 'Change the head of the Crook as it raises a card. It drops the lot. Once per hand',
    after: 'It has no cards at all. It asked you what happens next, and waited for the answer.',
  },
  snell: {
    sort: 'FINISHER',
    text: 'Mr Snell, without his hat, his coat and his gloves. You have seen him fold them. What was under them is a pair of scissors that somebody taught to be polite.',
    soft: 'him, when he straightens up after a cut. That is when he shines',
    hint: 'His waistcoat shines just before he bows. Strike then to stop the cut. The Pocket Metronome gives the cue',
    after: 'He has put himself down, points together.',
  },
  tinea: {
    sort: 'MOTH · MOTHER OF ALL OF THEM',
    text: 'Everything that chews in this wood is a child of hers. She has no mouth herself, and hasn’t eaten since the first of them was born. She sleeps with her feelers out, and what they feel for is light.',
    soft: 'her head, when she has flown into something',
    hint: 'In the dark she can only find what moves',
    after: 'She sleeps. Something small is asleep on her, and something smaller on that.',
    let: 'She never woke, or not enough to mind. The lamps are out. It was all she wanted.',
  },
  kite: {
    sort: 'WEATHER',
    text: 'A storm with a tail. Somebody flew it once, on a good day, and went in to tea. The string is still on it, with a brass key at the end, and it has hold of something round that it believes to be an egg.',
    soft: 'the knot in the middle of it, when it is down on the slates',
    hint: 'Lightning takes the best road down. Don’t be it. Brass is better',
    after: 'It is folded over what it was sitting on, and the sky has gone back to being weather.',
    let: 'The small one is under its wing. It has been told everything, by the sound of it, and is being told again.',
  },
  pike: {
    sort: 'FISH · NOBODY’S',
    text: 'Nine metres, and older than the water it is in. There is a gold ring in its lip from the last time anybody argued. It isn’t angry. It wonders about things with its mouth, that’s all.',
    soft: 'the roof of its mouth, just as the jaws are about to shut',
    hint: 'You needn’t. It lets anybody by who keeps to the edge',
    after: 'It lies at the bottom with its mouth shut, thinking it over.',
    let: 'It has had an eel, and is not thinking about you at all.',
  },
};
const ways: Record<Answer, string> = {
  away: 'be somewhere else',
  jump: 'jump it',
  duck: 'keep low',
  dash: 'go through it',
  behind: 'get behind it',
  close: 'stay close',
  beat: 'strike as it comes down',
  stitch: 'pin it',
};

/** While it is there: what it wants, where it is soft, and what it has just done. */
export function pageOf(f: Fight): ScanCard {
  const id = f.plan.id as BossId,
    { sort, text, soft, hint } = pages[id],
    phase = f.plan.phases[f.phase],
    move = phase?.moves[f.id],
    awake = !['asleep', 'over', 'settles'].includes(f.stage),
    facts = [`Wants: ${f.plan.wants}`, `Soft spot: ${soft}`];
  if (f.stage === 'asleep') facts.push('Now: it hasn’t moved');
  else if (awake && phase) facts.push(`Now: ${phase.says}`);
  if (awake && move) facts.push(`Did last: ${move.does}`, `Then: ${move.answers.slice(0, 2).map((a) => ways[a]).join(', or ')}`);
  if (hint) facts.push(hint);
  return { id: 'boss.' + id, title: f.plan.name, sort, tone: f.stage === 'over' ? 'lore' : 'threat', text, facts };
}
/** And long afterwards. */
export function pageAfter(plan: BossPlan, settled: boolean): ScanCard {
  const p = pages[plan.id as BossId];
  return { id: 'boss.' + plan.id, title: plan.name, sort: p.sort, tone: 'lore', text: (settled && p.let) || p.after, facts: [`Wanted: ${plan.wants}`] };
}
