/** What Oakum, Quillon and the Three say of the last animal you had a proper look at, and of the last stitch you learned. */
import type { Species } from '../game/types';
import type { Exchange, Voice } from '../people/talk';
import { beasts, crafts, type Teller } from './heard';
import type { Now } from './now';

/** What the hero calls them, when asking. */
const called: Record<string, string> = {
  nib: 'Nibs', shuttlejaw: 'Shuttlejaws', snips: 'Snips', heddle: 'Heddles', beadle: 'Beadles', tangle: 'Tangles', fleece: 'Fleeces', teasel: 'the Teasels', ermine: 'that white thing in the white', quill: 'Quills',
  spinner: 'Spinners', shears: 'the Shears', mordant: 'the Mordants', kermes: 'Kermes', scald: 'Scalds', grub: 'the grubs', moth: 'the moths', tatter: 'Tatters', linkman: 'the ones with the lamps', verger: 'Vergers',
  chorister: 'the round ones that sing', glim: 'the little lit fish', eel: 'the eels', pike: 'the big fish', deckle: 'the folding ones', punch: 'the Punches', kite: 'the kites', filament: 'the wire things', bristletail: 'Bristletails', rubbing: 'the people on the walls',
};
/** The last one looked at that this person has something to say about. */
const last = (n: Now, who: Teller) =>
  Object.keys(n.save.log)
    .filter((s) => beasts[s]?.[0] === who && !n.said(who, 'beast.' + s))
    .at(-1);
export const about = (who: Teller, line: Voice['line']): { opens: Exchange[]; asks: Exchange[] } => ({
  asks: Object.entries(beasts)
    .filter(([, [by]]) => by === who)
    .map(([s, [, text]]) => ({ id: 'beast.' + s, ask: `What do you know about ${called[s]}?`, when: (m) => m.n.beast(s as Species) && last(m.n, who) === s, say: () => [line(text)] })),
  opens: Object.entries(crafts)
    .filter(([, [by]]) => by === who)
    .map(([s, [, text]]) => ({ id: 'craft.' + s, when: (m) => m.met > 0 && m.n.save.stitches.at(-1) === s, say: () => [line(text)] })),
});
