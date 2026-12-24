/** What the Lens says about animals. The facts are read off the live animal and the real table, never written by hand. */
import type { ScanCard, Species } from '../game/types';
import type { Creature } from './creature';
import { opinion, regard, relations, type Bond, type Kind } from './relations';

interface Page {
  one: string;
  sort: string;
  tone: ScanCard['tone'];
  text: string;
  diet: string[];
  dread: string[];
  weak?: string;
  /** What to do about the thing it does. */
  answer?: string;
}
const pages: Record<Species, Page> = {
  nib: {
    one: 'a Nib',
    sort: 'PREY · LINT GRAZER',
    tone: 'alive',
    text: 'A thimble on two feet, with somebody worried inside. It eats lint, and will carry a tuft it cannot finish until it forgets which of them is the tuft. When one squeaks they all look the same way. The one who squeaked is usually right.',
    diet: ['lint'],
    dread: ['fire'],
  },
  shuttlejaw: {
    one: 'a Shuttlejaw',
    sort: 'PREDATOR · KEEPS A DEN',
    tone: 'threat',
    text: 'It has the shape of a weaving shuttle, and opens along the seam. It walks up walls as if the wall were late. What it catches it takes home alive, because it was brought up to eat at a table. It will not stand in good light. Asked why, it hisses.',
    diet: [],
    dread: ['fire', 'sparks', 'good light'],
    weak: 'the pale palate, when it is open',
  },
  snips: {
    one: 'a Snips',
    sort: 'NUISANCE · CUTS THREAD',
    tone: 'use',
    text: 'Two blades, one pivot, no hands. It hangs from ledges like washing nobody claimed. A tight thread upsets it, and it knows one way to help. Small bright things left on the floor are, by its law, finds. Singly they are cowards; at three they hold a quorum.',
    diet: ['what others leave'],
    dread: ['fire'],
    weak: 'the pivot; it drops like cutlery',
  },
  heddle: {
    one: 'a Heddle',
    sort: 'GIANT · GENTLE',
    tone: 'alive',
    text: 'Six metres of harp on four stilts. It combs lint out of the air and lets most of it fall, and a good part of the parish eats what it drops. It has never hurried. It does not mind being climbed. When the Beat comes it kneels, and there is room underneath for nine Nibs, or one of you.',
    diet: ['dust'],
    dread: [],
  },
  beadle: {
    one: 'a Beadle',
    sort: 'OFFICER · OF NOTHING',
    tone: 'threat',
    text: 'A bell that learned to disapprove. It walks its round and minds nobody, so long as nobody makes a sound. Then it minds that one person very much. It rings its own head for assistance. When it strikes the floor, the floor passes it on to everybody standing there; the blow has never learned to jump. The bylaws it enforces were repealed, loudly, which it also objected to.',
    diet: [],
    dread: ['noise'],
    weak: 'the back; and three good drops on the bell, though not all at once',
    answer: 'the slam runs along the floor. Be off the floor',
  },
};
const plural: Record<Kind, string> = {
  nib: 'Nibs',
  shuttlejaw: 'Shuttlejaws',
  snips: 'Snips',
  heddle: 'Heddles',
  beadle: 'Beadles',
  hero: 'you',
  people: 'townsfolk',
};
const list = (a: string[]) => (a.length ? a.join(', ') : 'nothing');
const row = (s: Species, bond: Bond) =>
  (Object.entries(relations[s]) as [Kind, [Bond, number]][]).filter(([, [b, f]]) => b === bond && f > 0.2).map(([k]) => plural[k]);
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

function habits(s: Species) {
  const p = pages[s],
    facts = [`Eats: ${list([...p.diet, ...row(s, 'eats')])}`, `Fears: ${list([...row(s, 'fears'), ...p.dread])}`];
  const mobs = row(s, 'mobs'),
    rivals = row(s, 'rivals');
  if (mobs.length) facts.push(`Gangs up on: ${list(mobs)}`);
  if (rivals.length) facts.push(`Won't share with: ${list(rivals)}`);
  if (s === 'beadle') facts.push('Objects to: whoever made that noise');
  return facts;
}
const advice = (p: Page) => [...(p.weak ? [`Soft spot: ${p.weak}`] : []), ...(p.answer ? [`Watch for: ${p.answer}`] : [])];
/** The species page on its own, for plinths and logbooks. */
export function cardOf(species: Species): ScanCard {
  const p = pages[species];
  return {
    id: species,
    title: upper(p.one.replace(/^an? /, '')),
    sort: p.sort,
    tone: p.tone,
    text: p.text,
    facts: [...habits(species), ...advice(p)],
  };
}

function towardYou(c: Creature) {
  const you = c.game.player,
    { bond, force } = regard(c, you),
    o = opinion(c, you);
  const known = c.senses.ghosts.get(you.id);
  const sees = known?.visible ? '' : known?.certainty ? '; has lost sight of you' : "; doesn't know you're here";
  const how =
    c.target === you && c.menace > 0.5
      ? 'has made up its mind'
      : bond === 'eats'
        ? c.needs.hunger < 0.25
          ? 'would eat you, but has eaten'
          : 'would like to eat you'
        : bond === 'fears'
          ? force > 0.6
            ? 'is terrified of you'
            : 'is wary of you'
          : bond === 'rivals'
            ? 'has a grievance against you'
            : bond === 'mobs'
              ? 'wants you gone'
              : o > 0.6
                ? 'trusts you'
                : o > 0.25
                  ? 'has decided you are all right'
                  : bond === 'curious'
                    ? 'is interested in you'
                    : o < -0.1
                      ? 'is losing patience with you'
                      : "doesn't mind you";
  return how + sees;
}
function mood(c: Creature) {
  if (c.dead) return 'dead';
  const { hunger, fear, tired } = c.needs;
  const feel = fear > 0.6 ? 'frightened' : fear > 0.25 ? 'uneasy' : hunger > 0.75 ? 'starving' : hunger > 0.45 ? 'hungry' : tired > 0.7 ? 'worn out' : 'content';
  return `${feel}, ${c.doing}`;
}

/** The page for one animal, as it is this second. */
export function cardFor(c: Creature): ScanCard {
  const p = pages[c.species],
    who = c.target;
  const facts = [...habits(c.species), `Mood: ${mood(c)}`];
  if (!c.dead) {
    if (who && !who.gone && who !== c.game.player) facts.push(`Minding: ${who.name ?? plural[who.kind as Kind] ?? who.kind}`);
    facts.push(`You: it ${towardYou(c)}`);
  }
  facts.push(...advice(p));
  return {
    id: c.species,
    title: `${c.name}, ${p.one}`,
    sort: c.dead ? 'REMAINS' : p.sort,
    tone: p.tone,
    text: `${p.text} This one is ${c.self.word}. ${c.self.history}`,
    facts,
  };
}
