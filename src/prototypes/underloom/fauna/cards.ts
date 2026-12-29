/** What the Lens says about animals. The facts are read off the live animal and the real table, never written by hand. */
import type { ScanCard, Species } from '../game/types';
import type { Breed } from './breed';
import { breeds } from './breeds';
import type { Creature } from './creature';
import { opinion, regard, relations, type Bond, type Kind } from './relations';

const plural = (k: Kind) => (k === 'hero' ? 'you' : k === 'people' ? 'townsfolk' : breeds[k].many);
const list = (a: string[]) => (a.length ? a.join(', ') : 'nothing');
const row = (s: Species, bond: Bond) =>
  (Object.entries(relations[s]) as [Kind, [Bond, number]][]).filter(([, [b, f]]) => b === bond && f > 0.2).map(([k]) => plural(k));
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

function habits(s: Species) {
  const p = breeds[s],
    facts = [`Eats: ${list([...p.diet, ...row(s, 'eats')])}`, `Fears: ${list([...row(s, 'fears'), ...p.dread])}`];
  const mobs = row(s, 'mobs'),
    rivals = row(s, 'rivals');
  if (mobs.length) facts.push(`Gangs up on: ${list(mobs)}`);
  if (rivals.length) facts.push(`Won't share with: ${list(rivals)}`);
  if (s === 'beadle') facts.push('Objects to: whoever made that noise');
  return facts;
}
// Start with what happens to the player. Keep diets, fears and weak spots on the breed.
const encounter: Record<Species, string> = {
  nib: 'It runs from danger and warns the others with a squeak.',
  shuttlejaw: 'It grabs you and carries you back to its den.',
  snips: 'It cuts the thread you swing from.',
  heddle: 'You can climb it and ride on its back.',
  beadle: 'Noise brings it running. Jump over the shock of its slam.',
  tangle: 'It grabs you when you touch it. Struggle to break free.',
  fleece: 'It shoves you away from its young.',
  teasel: 'It curls up and rolls straight at you.',
  ermine: 'It bursts out of the lint under your feet.',
  quill: 'It hides in its shell. Turn it over for a clear shot.',
  spinner: 'Step on her thread and she knows where you are.',
  shears: 'It drops on you from above. Watch the shadow.',
  mordant: 'It spits dye at you. Wash it off with clean water.',
  kermes: 'Throw one to lure Mordants away.',
  scald: 'It lifts you on its back, then bursts in a cloud of steam.',
  grub: 'It eats cloth and builds itself a case.',
  moth: 'It follows your light. Its dust puts you to sleep.',
  tatter: 'It trades with you and tells the others how you treated it.',
  linkman: 'It leads you into an ambush. Bring your own light.',
  verger: 'It attacks when you step into its light.',
  chorister: 'It goes quiet when you run up to it.',
  glim: 'Follow the shoal away from danger.',
  eel: 'It shocks you through the water. Keep still as its tail lights up.',
  pike: 'It swallows you if you stay in the water.',
  deckle: 'It hunts you edge on. Wet the paper or set it alight.',
  punch: 'It stamps you flat. Ride on top or jam it with a pin.',
  kite: 'Grab the string for a ride up to the roofs.',
  filament: 'It shocks you. A pin in the ground draws the spark away.',
  bristletail: 'It eats cloth and shies away from light.',
  rubbing: 'It moves only when you look away.',
};

const advice = (p: Breed) => [...(p.weak ? [`Weakness: ${p.weak}`] : []), ...(p.answer ? [`Try this: ${p.answer}`] : [])];
/** The species page on its own, for plinths and logbooks. */
export function cardOf(species: Species): ScanCard {
  const p = breeds[species];
  return {
    id: species,
    title: upper(p.one.replace(/^an? /, '')),
    sort: p.sort,
    tone: p.tone,
    text: `${encounter[species]} ${p.text}`,
    facts: [...advice(p), ...habits(species)],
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
  const p = breeds[c.species],
    who = c.target;
  const facts = [...advice(p), ...habits(c.species), `Mood: ${mood(c)}`];
  if (!c.dead) {
    if (who && !who.gone && who !== c.game.player) facts.push(`Minding: ${who.name ?? (who.kind in breeds ? plural(who.kind as Kind) : who.kind)}`);
    facts.push(`You: it ${towardYou(c)}`);
  }
  return {
    id: c.species,
    title: `${c.name}, ${p.one}`,
    sort: c.dead ? 'REMAINS' : p.sort,
    tone: p.tone,
    text: `${encounter[c.species]} ${p.text} This one is ${c.self.word}. ${c.self.history}`,
    facts,
  };
}
