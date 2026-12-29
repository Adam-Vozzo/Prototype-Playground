/**
 * What the Lens says about a boss. The words about what it is are written here; what it wants and how to answer its current move come out of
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
  /** What it can't stand, in one plain sentence. Each lies about, without a word, in the room before. */
  weak?: string;
  /** Another thing worth knowing that the fight doesn't say out loud. */
  hint?: string;
  /** Said of what is left of it. `let`: it settled, and nobody was beaten. */
  after: string;
  let?: string;
}
const pages: Record<BossId, Page> = {
  straw: { sort: 'PRACTICE', text: 'Hit this dummy to practise your strikes. It has no opinions, but it has a memory.', soft: 'all of it', after: 'It is leaning. It always leant.' },
  snarl: {
    sort: 'GREAT KNOT',
    text: 'It sweeps your legs and squeezes you between its arms. Every yard of it was tied by accident.',
    soft: 'the knot itself, while an arm of it lies on the floor',
    weak: 'It only grabs what moves: stand still, and its hands shut on nothing',
    hint: 'When it hangs overhead, dodge out of its shadow.',
    after: 'Only rope now, in a heap. You could coil it and hang it up, and one day somebody will.',
  },
  carder: {
    sort: 'ENGINE',
    text: 'It drags you into its combs. Nobody ever told it the wool was straight.',
    soft: 'the red wheels on its arms and back',
    weak: 'One full swing of the Loom Weight staves a wheel in, and its arm drops',
    hint: 'Without it, jam the wheel with a pin and plunge on it.',
    after: 'Stopped. There is a tuft of clean wool still in one hand, combed as straight as anything ever was.',
  },
  dowager: {
    sort: 'SHEARS · ELDEST',
    text: 'She snips at your feet and lunges with both blades. Every pair of Shears in the Creel is a daughter of hers.',
    soft: 'her head and neck, while her points are stuck in the boards',
    weak: 'Stand in the loop of red thread and dodge as she snips, and the chandelier comes down on her',
    hint: 'Hook her trailing bobbin with the Gaff.',
    after: 'She sits with her blades crossed in front of her. It is very quiet without the snipping.',
    let: 'She let you by. She is still looking at the end of your scarf, but she has folded her blades.',
  },
  provost: {
    sort: 'BELL',
    text: 'It hears your steps and falls on the sound. It can hear a stitch drop two floors down.',
    soft: 'plunge on its crown when it tips over',
    weak: 'It goes by ear: dash as it leans back, and it falls on the sound you left behind',
    hint: 'A blow with the Baize Muffle on tips it as well.',
    after: 'It hangs still. If you put your hand on it, it hums, a very little, and stops when it notices.',
    let: 'It is listening to somebody else now. It seems to like that better.',
  },
  murrey: {
    sort: 'DYER · ONE OF FOUR HANDS',
    text: 'He throws hot dye and sends waves across the floor. He’s been dyed so often he’s come out black.',
    soft: 'the vat, when he leans on his paddle',
    weak: 'Knock a pot of a different colour into his vat, and the dye sets round him',
    hint: 'Beeswax turns aside dye and waves, but steam still burns.',
    after: 'He is letting things dry. He says that is most of it, really, and always was.',
  },
  treadler: {
    sort: 'TREADLER · ONE OF FOUR HANDS',
    text: 'Her stamp sends a wave along the floor. She’s been under water so long she has a tail, and nobody’s told her.',
    soft: 'her good ear, at the top of her',
    weak: 'She has only to hear you: ring your hat beside her ear',
    hint: 'Follow the pink seam up her tail, lap and arm, and stay by the lamp at her ear.',
    after: 'She has let go of the pedal and gone for a swim. She keeps looking round to see what is following her.',
  },
  reader: {
    sort: 'READER · ONE OF FOUR HANDS',
    text: 'It cuts you with whole hands of cards. It read ahead once and has never been surprised since.',
    soft: 'the gown as it deals, or while it gathers its cards',
    weak: 'Change the head of the Crook as it raises a card, and it drops the lot, once in every hand',
    after: 'It has no cards at all. It asked you what happens next, and waited for the answer.',
  },
  snell: {
    sort: 'FINISHER',
    text: 'He cuts across your path with his blades. Under the waistcoat he’s a pair of scissors taught to be polite.',
    soft: 'his body as he straightens after a cut',
    weak: 'Strike as his waistcoat shines, just before he bows, and the cut never comes',
    hint: 'The Pocket Metronome marks the moment.',
    after: 'He has put himself down, points together.',
  },
  tinea: {
    sort: 'MOTH · MOTHER OF ALL OF THEM',
    text: 'She dives at your light. Everything that chews in this wood is a child of hers.',
    soft: 'her head, when she has flown into something',
    weak: 'Stand by a lamp or a candle when her shadow comes for you, and she flies into that instead',
    hint: 'Stand still in the dark. She can only find what moves.',
    after: 'She sleeps. Something small is asleep on her, and something smaller on that.',
    let: 'She never woke, or not enough to mind. The lamps are out. It was all she wanted.',
  },
  kite: {
    sort: 'WEATHER',
    text: 'It calls lightning down on you. Somebody flew it once, on a good day, and went in to tea.',
    soft: 'the knot in the middle of it, when it is down on the slates',
    weak: 'Stand by the brass key when the Crook hums, and the lightning goes up the string and brings it down',
    hint: 'With the Bosun’s Thimble, hold Small Toll for the high note.',
    after: 'It is folded over what it was sitting on, and the sky has gone back to being weather.',
    let: 'The small one is under its wing. It has been told everything, by the sound of it, and is being told again.',
  },
  pike: {
    sort: 'FISH · NOBODY’S',
    text: 'It lunges with its mouth open and swallows you. It wonders about things with its mouth.',
    soft: 'the roof of its mouth when that is red, and its flanks a little',
    weak: 'Strike the roof of its mouth as it turns red, and it chokes and rolls over',
    hint: 'A charged pin in there does the same. Keep to the edge or give it an eel.',
    after: 'It lies at the bottom with its mouth shut, thinking it over.',
    let: 'It has had an eel, and is not thinking about you at all.',
  },
};
const ways: Record<Answer, string> = {
  away: 'move out of reach',
  jump: 'jump it',
  duck: 'keep low',
  dash: 'dash through it',
  behind: 'get behind it',
  close: 'stay close',
  beat: 'strike as it comes down',
  stitch: 'pin it',
};

/** While it is there: what it wants, where it is soft, and how to dodge. */
export function pageOf(f: Fight): ScanCard {
  if (f.stage === 'over') return pageAfter(f.plan, f.ring.flag(f.plan.flag + '-settled'));
  const id = f.plan.id as BossId,
    { sort, text, soft, weak, hint } = pages[id],
    move = f.on && f.plan.phases[f.phase]?.moves[f.id],
    facts = [`Soft spot: ${soft}`];
  if (weak) facts.push(`Weakness: ${weak}`);
  if (hint) facts.push(hint);
  if (move) facts.push(`This move: ${move.answers.slice(0, 2).map((a) => ways[a]).join(' or ')}`);
  else facts.push(`Wants: ${f.plan.wants}`);
  return { id: 'boss.' + id, title: f.plan.name, sort, tone: 'threat', text, facts };
}
/** And long afterwards. */
export function pageAfter(plan: BossPlan, settled: boolean): ScanCard {
  const p = pages[plan.id as BossId];
  return { id: 'boss.' + plan.id, title: plan.name, sort: p.sort, tone: 'lore', text: (settled && p.let) || p.after, facts: [`Soft spot: ${p.soft}`, ...(p.weak ? [`Weakness: ${p.weak}`] : []), ...(p.hint ? [p.hint] : []), `Wanted: ${plan.wants}`] };
}
